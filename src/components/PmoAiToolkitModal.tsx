import React, { useState } from 'react';
import {
  X,
  Sparkles,
  FileText,
  Map,
  FileCheck2,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Plus,
  ArrowRight,
  Copy,
  Check,
  AlertCircle,
  Clock,
  UserCheck,
  Download,
  Layers,
  Zap,
  Shield,
  FileSpreadsheet
} from 'lucide-react';
import {
  PmoMeetingMinutesResult,
  PmoProjectPlanResult,
  PmoSorResult,
  PmoStatusReportResult,
  PmoCompiledDocResult,
  TeamMember,
  Board
} from '../types';

interface PmoAiToolkitModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeBoard: Board | null;
  teamMembers: TeamMember[];
  onRefreshBoard?: () => void;
}

export const PmoAiToolkitModal: React.FC<PmoAiToolkitModalProps> = ({
  isOpen,
  onClose,
  activeBoard,
  teamMembers,
  onRefreshBoard
}) => {
  const [activeTab, setActiveTab] = useState<'minutes' | 'wbs' | 'sor' | 'status' | 'compiler'>('minutes');
  const [copied, setCopied] = useState(false);

  // 1. Meeting Minutes state
  const [transcript, setTranscript] = useState(
    `Zapisnik sa PMO sastanka (02.08.2026):\n- Slaviša: Potrebno je završiti integraciju novog REST backend endpointa za obradu sastanaka.\n- Ana: Ja ću preuzeti kreiranje UI komponenata i modalnih dijaloga u React-u.\n- Marko: Pripremiću testne podatke i proveriti RACI dodelu odgovornosti.\n- Odluka: Rok za prvu fazu je petak, svi zadaci moraju imati procenjene Story Point-ove i definisane podzadatke.`
  );
  const [loadingMinutes, setLoadingMinutes] = useState(false);
  const [minutesResult, setMinutesResult] = useState<PmoMeetingMinutesResult | null>(null);
  const [selectedActionItems, setSelectedActionItems] = useState<number[]>([]);
  const [approvingCards, setApprovingCards] = useState(false);
  const [cardsImportedNotice, setCardsImportedNotice] = useState<string | null>(null);

  // 2. Project Plan WBS state
  const [wbsScope, setWbsScope] = useState(
    'Izrada enterprise PMO platforme sa podrškom za upravljanje zadacima, RACI matricom, SpecDev specifikacijama i nativnim PMO AI modulima za automatizaciju izveštavanja.'
  );
  const [wbsProjectType, setWbsProjectType] = useState('Enterprise Web Platform');
  const [loadingWbs, setLoadingWbs] = useState(false);
  const [wbsResult, setWbsResult] = useState<PmoProjectPlanResult | null>(null);
  const [importingWbs, setImportingWbs] = useState(false);

  // 3. SOR Creator state
  const [sorInput, setSorInput] = useState(
    'Potrebno je definisati zahteve za automatsko generisanje zvanične SOR (Statement of Requirements) dokumentacije sa funkcionalnim, nefunkcionalnim i sigurnosnim zahtevima.'
  );
  const [sorDomain, setSorDomain] = useState('Software Engineering & PMO');
  const [loadingSor, setLoadingSor] = useState(false);
  const [sorResult, setSorResult] = useState<PmoSorResult | null>(null);
  const [importingSorSpec, setImportingSorSpec] = useState(false);

  // 4. Status Report state
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [statusResult, setStatusResult] = useState<PmoStatusReportResult | null>(null);

  // 5. Compiler state
  const [compilerNotes, setCompilerNotes] = useState('Projekat je u završnoj fazi sprinta sa visokim stepenom stabilnosti i verifikovanim BDD scenarijima.');
  const [loadingCompiler, setLoadingCompiler] = useState(false);
  const [compilerResult, setCompilerResult] = useState<PmoCompiledDocResult | null>(null);

  if (!isOpen) return null;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // --- Handlers ---
  const handleParseMinutes = async () => {
    setLoadingMinutes(true);
    setCardsImportedNotice(null);
    try {
      const res = await fetch('/api/ai/meeting-minutes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript,
          teamMembers: teamMembers.map(m => m.name)
        })
      });
      const data = await res.json();
      setMinutesResult(data);
      if (data?.actionItems) {
        setSelectedActionItems(data.actionItems.map((_: any, i: number) => i));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMinutes(false);
    }
  };

  const handleApproveActionItems = async () => {
    if (!minutesResult || !minutesResult.actionItems) return;
    setApprovingCards(true);
    const approvedTasks = minutesResult.actionItems.filter((_, idx) => selectedActionItems.includes(idx));

    try {
      const res = await fetch('/api/ai/meeting-minutes/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks: approvedTasks,
          boardId: activeBoard?.id
        })
      });
      const data = await res.json();
      if (data.success) {
        setCardsImportedNotice(`Uspešno kreirano ${data.count} kartica na Kanban tabli!`);
        if (onRefreshBoard) onRefreshBoard();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setApprovingCards(false);
    }
  };

  const handleGenerateWbs = async () => {
    setLoadingWbs(true);
    try {
      const res = await fetch('/api/ai/generate-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope: wbsScope, projectType: wbsProjectType })
      });
      const data = await res.json();
      setWbsResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingWbs(false);
    }
  };

  const handleImportWbs = async () => {
    if (!wbsResult) return;
    setImportingWbs(true);
    try {
      const res = await fetch('/api/ai/generate-plan/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: wbsResult, boardId: activeBoard?.id })
      });
      const data = await res.json();
      if (data.success) {
        alert(`WBS Plan je uspešno uvezen! Kreirano je ${data.count} novih kartica.`);
        if (onRefreshBoard) onRefreshBoard();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setImportingWbs(false);
    }
  };

  const handleGenerateSor = async () => {
    setLoadingSor(true);
    try {
      const res = await fetch('/api/ai/generate-sor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ promptInput: sorInput, domain: sorDomain })
      });
      const data = await res.json();
      setSorResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSor(false);
    }
  };

  const handleImportSorSpec = async () => {
    if (!sorResult) return;
    setImportingSorSpec(true);
    try {
      const res = await fetch('/api/ai/generate-sor/import-spec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sor: sorResult,
          projectId: activeBoard?.projectId,
          boardId: activeBoard?.id
        })
      });
      const data = await res.json();
      if (data.success) {
        alert(`Uspešno kreirana nova SpecDev specifikacija: [${data.spec.code}] ${data.spec.title}`);
        if (onRefreshBoard) onRefreshBoard();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setImportingSorSpec(false);
    }
  };

  const handleGenerateStatusReport = async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch('/api/ai/status-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ boardId: activeBoard?.id })
      });
      const data = await res.json();
      setStatusResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStatus(false);
    }
  };

  const handleCompileDoc = async () => {
    setLoadingCompiler(true);
    try {
      const res = await fetch('/api/ai/compile-doc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ boardId: activeBoard?.id, notes: compilerNotes })
      });
      const data = await res.json();
      setCompilerResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingCompiler(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header Banner */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white border-b border-indigo-700/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600/50 rounded-2xl border border-indigo-400/30 text-indigo-200 shadow-inner">
              <Sparkles size={22} className="text-indigo-300 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-indigo-500/30 text-indigo-200 px-2 py-0.5 rounded-full border border-indigo-400/30">
                  PM_AI_UC Toolkit
                </span>
                <span className="text-xs text-indigo-300 font-mono">v1.0 Native TS</span>
              </div>
              <h2 className="text-lg font-black font-display text-white mt-0.5">
                SmartPM PMO AI Use Cases Studio
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-indigo-200 hover:text-white hover:bg-white/10 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-6 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
          <button
            onClick={() => setActiveTab('minutes')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'minutes'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <FileText size={15} />
            <span>1. Meeting Minutes</span>
          </button>

          <button
            onClick={() => setActiveTab('wbs')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'wbs'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Map size={15} />
            <span>2. WBS & Plan</span>
          </button>

          <button
            onClick={() => setActiveTab('sor')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'sor'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <FileCheck2 size={15} />
            <span>3. SOR Generator</span>
          </button>

          <button
            onClick={() => setActiveTab('status')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'status'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <BarChart3 size={15} />
            <span>4. Status Report</span>
          </button>

          <button
            onClick={() => setActiveTab('compiler')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'compiler'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <BookOpen size={15} />
            <span>5. Master Doc Compiler</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800 dark:text-slate-200">
          {/* TAB 1: MEETING MINUTES TO TASKS */}
          {activeTab === 'minutes' && (
            <div className="space-y-5">
              <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-4 flex items-start justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-indigo-950 dark:text-indigo-200 flex items-center gap-2">
                    <FileText size={18} className="text-indigo-600" /> Meeting Minutes to Kanban Tasks Converter
                  </h3>
                  <p className="text-xs text-indigo-800 dark:text-indigo-300 mt-1">
                    Unesite sirov transkript ili beleške sa sastanka. AI automatski ekstrahuje naslove, opise, zadate članove, Story Point procene i kreira podzadatke.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Transkript / Beleške sa sastanka:
                </label>
                <textarea
                  value={transcript}
                  onChange={e => setTranscript(e.target.value)}
                  rows={5}
                  className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none font-mono"
                  placeholder="Unesite ovde tekst sa sastanka..."
                />
              </div>

              <button
                onClick={handleParseMinutes}
                disabled={loadingMinutes || !transcript.trim()}
                className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold shadow-md disabled:opacity-50 transition-all"
              >
                {loadingMinutes ? (
                  <>
                    <Clock size={16} className="animate-spin" /> Obrada transkripta...
                  </>
                ) : (
                  <>
                    <Zap size={16} /> Ekstrahuj Zadatke sa AI
                  </>
                )}
              </button>

              {/* Result display */}
              {minutesResult && (
                <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                  {minutesResult.isFallback && (
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
                      <AlertCircle size={16} className="shrink-0" />
                      <span>Rezultat izgenerisan pomoću SmartPM Fallback Engine-a (bez eksterne kvote).</span>
                    </div>
                  )}

                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <h4 className="font-extrabold text-xs text-slate-900 dark:text-white">Sažetak sastanka:</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{minutesResult.summary}</p>
                    {minutesResult.decisions?.length > 0 && (
                      <div className="pt-2">
                        <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">Ključne odluke:</span>
                        <ul className="text-xs text-slate-600 dark:text-slate-300 list-disc list-inside space-y-0.5 mt-1">
                          {minutesResult.decisions.map((d, i) => (
                            <li key={i}>{d}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Extracted Tasks Table */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-extrabold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                        <CheckCircle2 size={16} className="text-emerald-500" /> Ekstrahovani Zadaci ({minutesResult.actionItems.length})
                      </h4>
                      <span className="text-[11px] text-slate-500">
                        Izabrano za uvoz: {selectedActionItems.length}/{minutesResult.actionItems.length}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {minutesResult.actionItems.map((item, idx) => {
                        const isSelected = selectedActionItems.includes(idx);
                        return (
                          <div
                            key={idx}
                            onClick={() => {
                              setSelectedActionItems(prev =>
                                isSelected ? prev.filter(i => i !== idx) : [...prev, idx]
                              );
                            }}
                            className={`p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                              isSelected
                                ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-300 dark:border-indigo-700'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 opacity-60'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-2.5">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => {}}
                                  className="rounded text-indigo-600 focus:ring-indigo-500"
                                />
                                <div>
                                  <h5 className="font-bold text-xs text-slate-900 dark:text-white">{item.title}</h5>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.description}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0 text-[10px]">
                                <span className="px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-bold">
                                  {item.storyPoints} SP
                                </span>
                                <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-medium">
                                  {item.priority}
                                </span>
                              </div>
                            </div>

                            {item.assigneeName && (
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                                <UserCheck size={12} className="text-indigo-500" />
                                <span>Dodeljeno: <strong>{item.assigneeName}</strong></span>
                              </div>
                            )}

                            {item.subtasks?.length > 0 && (
                              <div className="pl-6 space-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                {item.subtasks.map((st, sIdx) => (
                                  <div key={sIdx} className="flex items-center gap-1.5">
                                    <span className="w-1 h-1 rounded-full bg-indigo-400" />
                                    <span>{st}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-2 flex items-center justify-between">
                      <button
                        onClick={handleApproveActionItems}
                        disabled={approvingCards || selectedActionItems.length === 0}
                        className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold shadow-md disabled:opacity-50 transition-all"
                      >
                        {approvingCards ? (
                          <>
                            <Clock size={16} className="animate-spin" /> Kreiranje kartica...
                          </>
                        ) : (
                          <>
                            <Plus size={16} /> Odobri i Kreiraj {selectedActionItems.length} Kartica na Tabli
                          </>
                        )}
                      </button>

                      {cardsImportedNotice && (
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <Check size={16} /> {cardsImportedNotice}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PROJECT PLAN & WBS GENERATOR */}
          {activeTab === 'wbs' && (
            <div className="space-y-5">
              <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-4">
                <h3 className="font-extrabold text-sm text-indigo-950 dark:text-indigo-200 flex items-center gap-2">
                  <Map size={18} className="text-indigo-600" /> WBS Project Plan Generator
                </h3>
                <p className="text-xs text-indigo-800 dark:text-indigo-300 mt-1">
                  Generišite višenivojski projektni plan podeljen po fazama, stream-ovima i sprint zadacima sa 1-click opcijom uvoza u aktivnu tablu.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Opis obima projekta (Scope / Charter):
                  </label>
                  <textarea
                    value={wbsScope}
                    onChange={e => setWbsScope(e.target.value)}
                    rows={4}
                    className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Opišite ciljeve i obim projekta..."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Tip projekta:
                  </label>
                  <select
                    value={wbsProjectType}
                    onChange={e => setWbsProjectType(e.target.value)}
                    className="w-full p-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="Enterprise Web Platform">Enterprise Web Platform</option>
                    <option value="Mobile Application">Mobile Application</option>
                    <option value="AI Integration & Data Science">AI Integration & Data Science</option>
                    <option value="Infrastructure Migration">Infrastructure Migration</option>
                  </select>

                  <button
                    onClick={handleGenerateWbs}
                    disabled={loadingWbs || !wbsScope.trim()}
                    className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold shadow-md disabled:opacity-50 transition-all"
                  >
                    {loadingWbs ? (
                      <>
                        <Clock size={16} className="animate-spin" /> Generisanje WBS-a...
                      </>
                    ) : (
                      <>
                        <Zap size={16} /> Generiši WBS Plan
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* WBS Result */}
              {wbsResult && (
                <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white font-display">
                        {wbsResult.projectName}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Ukupno procenjeno trajanje: <strong>{wbsResult.totalEstimatedWeeks} nedelja</strong>
                      </p>
                    </div>

                    <button
                      onClick={handleImportWbs}
                      disabled={importingWbs}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold shadow-md disabled:opacity-50 transition-all"
                    >
                      {importingWbs ? 'Uvoz u tablu...' : 'Uvezi WBS u Kanban Tablu'}
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
                    {wbsResult.execSummary}
                  </p>

                  <div className="space-y-3">
                    {wbsResult.phases?.map((phase, idx) => (
                      <div key={idx} className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-bold flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <h5 className="font-extrabold text-xs text-slate-900 dark:text-white">{phase.phaseName}</h5>
                          </div>
                          <span className="text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded">
                            {phase.durationWeeks} ned. | Stream: {phase.stream}
                          </span>
                        </div>

                        {phase.deliverables?.length > 0 && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            <strong>Isporuke (Deliverables):</strong> {phase.deliverables.join(' • ')}
                          </div>
                        )}

                        <div className="space-y-1.5 pl-2">
                          {phase.tasks?.map((t, tIdx) => (
                            <div key={tIdx} className="p-2 bg-slate-50 dark:bg-slate-900/60 rounded-lg text-xs flex items-center justify-between">
                              <span className="font-semibold text-slate-800 dark:text-slate-200">{t.title}</span>
                              <div className="flex items-center gap-2 text-[10px]">
                                <span className="text-indigo-600 font-bold">{t.storyPoints} SP</span>
                                <span className="text-slate-400">[{t.priority}]</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SOR CREATION */}
          {activeTab === 'sor' && (
            <div className="space-y-5">
              <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-4">
                <h3 className="font-extrabold text-sm text-indigo-950 dark:text-indigo-200 flex items-center gap-2">
                  <FileCheck2 size={18} className="text-indigo-600" /> Statement of Requirements (SOR) Creator
                </h3>
                <p className="text-xs text-indigo-800 dark:text-indigo-300 mt-1">
                  Generišite zvanični SOR dokument sa funkcionalnim i nefunkcionalnim zahtevima, kriterijumima prihvatanja i direktnom konverzijom u SpecDev.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Korisnički unos zahteva:
                  </label>
                  <textarea
                    value={sorInput}
                    onChange={e => setSorInput(e.target.value)}
                    rows={4}
                    className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none font-mono"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Poslovni domen:
                  </label>
                  <input
                    type="text"
                    value={sorDomain}
                    onChange={e => setSorDomain(e.target.value)}
                    className="w-full p-2.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                  />

                  <button
                    onClick={handleGenerateSor}
                    disabled={loadingSor || !sorInput.trim()}
                    className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold shadow-md disabled:opacity-50 transition-all"
                  >
                    {loadingSor ? (
                      <>
                        <Clock size={16} className="animate-spin" /> Generisanje SOR-a...
                      </>
                    ) : (
                      <>
                        <Zap size={16} /> Generiši SOR Dokument
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* SOR Result */}
              {sorResult && (
                <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">
                        {sorResult.suggestedSpecCode} | {sorResult.version}
                      </span>
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mt-1">
                        {sorResult.documentTitle}
                      </h4>
                    </div>

                    <button
                      onClick={handleImportSorSpec}
                      disabled={importingSorSpec}
                      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold shadow-md disabled:opacity-50 transition-all"
                    >
                      {importingSorSpec ? 'Sačuvanje...' : 'Sačuvaj u SpecDev Specifikacije'}
                    </button>
                  </div>

                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1 text-xs">
                    <p><strong>Poslovni kontekst:</strong> {sorResult.businessContext}</p>
                    <p><strong>Obim:</strong> {sorResult.scopeOverview}</p>
                  </div>

                  {/* Requirements List */}
                  <div className="space-y-3">
                    <h5 className="font-extrabold text-xs text-slate-900 dark:text-white">Zahtevi sistema ({sorResult.requirements?.length}):</h5>
                    {sorResult.requirements?.map((req, idx) => (
                      <div key={idx} className="p-3.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                            [{req.id}] {req.title}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                            {req.type} • {req.priority}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300">{req.description}</p>
                        {req.acceptanceCriteria?.length > 0 && (
                          <div className="text-[11px] text-slate-500 pl-3 border-l-2 border-indigo-400 space-y-0.5">
                            <strong>Kriterijumi prihvatanja:</strong>
                            {req.acceptanceCriteria.map((ac, aIdx) => (
                              <div key={aIdx}>- {ac}</div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: STATUS REPORTING */}
          {activeTab === 'status' && (
            <div className="space-y-5">
              <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-indigo-950 dark:text-indigo-200 flex items-center gap-2">
                    <BarChart3 size={18} className="text-indigo-600" /> Executive Status Reporting Engine
                  </h3>
                  <p className="text-xs text-indigo-800 dark:text-indigo-300 mt-1">
                    Generišite zvanični statusni izveštaj iz trenutnog stanja zadataka, metrika realizacije i aktivnih rizika.
                  </p>
                </div>

                <button
                  onClick={handleGenerateStatusReport}
                  disabled={loadingStatus}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold shadow-md disabled:opacity-50 transition-all shrink-0"
                >
                  {loadingStatus ? (
                    <>
                      <Clock size={16} className="animate-spin" /> Generisanje...
                    </>
                  ) : (
                    <>
                      <Zap size={16} /> Izgeneriši Status Report
                    </>
                  )}
                </button>
              </div>

              {/* Status Report Result */}
              {statusResult && (
                <div className="space-y-5 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                        Health Status: {statusResult.healthStatus}
                      </span>
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mt-1">
                        Executive Status Report - {statusResult.reportDate}
                      </h4>
                    </div>

                    <button
                      onClick={() => copyToClipboard(JSON.stringify(statusResult, null, 2))}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold transition-all"
                    >
                      {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                      <span>{copied ? 'Kopirano' : 'Kopiraj JSON'}</span>
                    </button>
                  </div>

                  {/* Velocity metrics */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
                    <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                      <span className="text-[10px] uppercase text-slate-400 font-bold">Kartice</span>
                      <div className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                        {statusResult.velocityMetrics?.completedCards} / {statusResult.velocityMetrics?.totalCards}
                      </div>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                      <span className="text-[10px] uppercase text-slate-400 font-bold">Realizacija</span>
                      <div className="text-base font-extrabold text-indigo-600 dark:text-indigo-400 mt-0.5">
                        {statusResult.velocityMetrics?.completionPercentage}%
                      </div>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                      <span className="text-[10px] uppercase text-slate-400 font-bold">Story Points</span>
                      <div className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                        {statusResult.velocityMetrics?.completedPoints} / {statusResult.velocityMetrics?.totalPoints}
                      </div>
                    </div>
                    <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                      <span className="text-[10px] uppercase text-slate-400 font-bold">Zdravlje</span>
                      <div className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                        {statusResult.healthStatus}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 text-xs">
                    <h5 className="font-extrabold text-slate-900 dark:text-white">Izvršni Sažetak:</h5>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{statusResult.executiveSummary}</p>
                  </div>

                  {/* Achievements */}
                  <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 text-xs">
                    <h5 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                      <CheckCircle2 size={16} className="text-emerald-500" /> Ključna Postignuća:
                    </h5>
                    <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-300">
                      {statusResult.keyAchievements?.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Risks & Mitigation */}
                  <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 text-xs">
                    <h5 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-2 text-amber-600 dark:text-amber-400">
                      <Shield size={16} /> Rizici i Mere Ublažavanja:
                    </h5>
                    <div className="space-y-2">
                      {statusResult.activeRisksAndBlockers?.map((r, i) => (
                        <div key={i} className="p-2.5 bg-slate-50 dark:bg-slate-900/60 rounded-lg space-y-1">
                          <div className="flex items-center justify-between font-bold">
                            <span>Rizik: {r.risk}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">{r.impact} Impact</span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400"><strong>Mitigacija:</strong> {r.mitigation}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: MASTER DOCUMENT COMPILER */}
          {activeTab === 'compiler' && (
            <div className="space-y-5">
              <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-4">
                <h3 className="font-extrabold text-sm text-indigo-950 dark:text-indigo-200 flex items-center gap-2">
                  <BookOpen size={18} className="text-indigo-600" /> Project Document Compiler
                </h3>
                <p className="text-xs text-indigo-800 dark:text-indigo-300 mt-1">
                  Kompajlirajte sve komponente projekta (WBS plan, SpecDev dokumente, RACI matricu i Kanban kartice) u jedinstveni Markdown/PDF master izveštaj.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Dodatne beleške rukovodioca za master dokument:
                </label>
                <textarea
                  value={compilerNotes}
                  onChange={e => setCompilerNotes(e.target.value)}
                  rows={3}
                  className="w-full p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <button
                onClick={handleCompileDoc}
                disabled={loadingCompiler}
                className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-extrabold shadow-md disabled:opacity-50 transition-all"
              >
                {loadingCompiler ? (
                  <>
                    <Clock size={16} className="animate-spin" /> Kompajliranje dokumenta...
                  </>
                ) : (
                  <>
                    <Layers size={16} /> Kompajliraj Master Dokument
                  </>
                )}
              </button>

              {/* Compiled Result */}
              {compilerResult && (
                <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {compilerResult.documentTitle}.md ({compilerResult.sectionsCount} sekcija)
                    </span>

                    <button
                      onClick={() => copyToClipboard(compilerResult.markdownContent)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-bold transition-all"
                    >
                      {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                      <span>{copied ? 'Kopirano' : 'Kopiraj Markdown'}</span>
                    </button>
                  </div>

                  <pre className="p-4 bg-slate-900 text-slate-100 rounded-2xl text-xs font-mono overflow-x-auto whitespace-pre-wrap max-h-96 border border-slate-800 leading-relaxed">
                    {compilerResult.markdownContent}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
