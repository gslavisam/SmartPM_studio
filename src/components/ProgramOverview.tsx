import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Briefcase,
  Layers,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  BarChart3,
  Filter,
  Search,
  ChevronDown,
  ChevronUp,
  UserCheck,
  Zap,
  FolderGit2,
  Calendar,
  ExternalLink,
  ShieldCheck,
  Building2,
  SlidersHorizontal,
  ArrowRight,
  Check,
  X
} from 'lucide-react';
import { Project as ProjectType, Board as BoardType, Card, Column } from '../types';

interface ProgramOverviewProps {
  projects: ProjectType[];
  boards: BoardType[];
  allCards: Card[];
  allColumns: Column[];
  onSelectProject?: (projectId: string) => void;
  onSelectBoard?: (boardId: string) => void;
  onOpenCardDetails?: (card: Card) => void;
}

export const ProgramOverview: React.FC<ProgramOverviewProps> = ({
  projects,
  boards,
  allCards,
  allColumns,
  onSelectProject,
  onSelectBoard,
  onOpenCardDetails
}) => {
  // Selected project IDs for the Program filter (default: all projects selected)
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [searchMember, setSearchMember] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'R' | 'A' | 'C' | 'I'>('all');
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsProjectDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Initialize selectedProjectIds when projects arrive
  useEffect(() => {
    if (projects.length > 0 && selectedProjectIds.length === 0) {
      setSelectedProjectIds(projects.map((p) => p.id));
    }
  }, [projects]);

  const toggleProjectSelection = (projId: string) => {
    if (selectedProjectIds.includes(projId)) {
      if (selectedProjectIds.length === 1) return; // keep at least 1
      setSelectedProjectIds(selectedProjectIds.filter((id) => id !== projId));
    } else {
      setSelectedProjectIds([...selectedProjectIds, projId]);
    }
  };

  const selectAllProjects = () => {
    setSelectedProjectIds(projects.map((p) => p.id));
  };

  const deselectAllProjects = () => {
    if (projects.length > 0) {
      // Keep at least the first one
      setSelectedProjectIds([projects[0].id]);
    }
  };

  // Filtered boards & cards belonging to selected projects in the program
  const activeProgramBoards = useMemo(() => {
    return boards.filter((b) => selectedProjectIds.includes(b.projectId));
  }, [boards, selectedProjectIds]);

  const activeProgramBoardIds = useMemo(() => {
    return activeProgramBoards.map((b) => b.id);
  }, [activeProgramBoards]);

  const activeProgramColumns = useMemo(() => {
    return allColumns.filter((col) => activeProgramBoardIds.includes(col.boardId));
  }, [allColumns, activeProgramBoardIds]);

  const activeProgramColumnIds = useMemo(() => {
    return activeProgramColumns.map((col) => col.id);
  }, [activeProgramColumns]);

  const activeProgramCards = useMemo(() => {
    return allCards.filter((card) => activeProgramColumnIds.includes(card.columnId));
  }, [allCards, activeProgramColumnIds]);

  // Map of columnId -> boardId / columnName
  const columnMap = useMemo(() => {
    const map = new Map<string, { boardId: string; name: string; isDone: boolean }>();
    allColumns.forEach((col) => {
      const lowerName = col.name.toLowerCase();
      const isDone = lowerName.includes('done') || lowerName.includes('complete') || lowerName.includes('završ');
      map.set(col.id, { boardId: col.boardId, name: col.name, isDone });
    });
    return map;
  }, [allColumns]);

  // Map of boardId -> project name & board name
  const boardMap = useMemo(() => {
    const map = new Map<string, { boardName: string; projectId: string; projectName: string }>();
    boards.forEach((b) => {
      const proj = projects.find((p) => p.id === b.projectId);
      map.set(b.id, {
        boardName: b.name,
        projectId: b.projectId,
        projectName: proj ? proj.name : 'Workspace'
      });
    });
    return map;
  }, [boards, projects]);

  // Collect all unique team members across boards & cards in the selected program
  const globalMembersList = useMemo(() => {
    const memberMap = new Map<
      string,
      {
        id: string;
        name: string;
        role?: string;
        avatar?: string;
        color?: string;
        assignedProjects: Set<string>;
        assignedBoards: Set<string>;
      }
    >();

    // Seed default known team members
    const defaultMembers = [
      { id: 'mem_slavisa_g', name: 'Slaviša G.', role: 'Project Manager', color: '#4f46e5' },
      { id: 'mem_milica_k', name: 'Milica K.', role: 'Backend Developer', color: '#059669' },
      { id: 'mem_ana_s', name: 'Ana S.', role: 'UI/UX Designer', color: '#d97706' },
      { id: 'mem_marko_p', name: 'Marko P.', role: 'Tech Lead / Architect', color: '#2563eb' },
      { id: 'mem_jelena_n', name: 'Jelena N.', role: 'QA Engineer', color: '#dc2626' },
      { id: 'mem_nikola_i', name: 'Nikola I.', role: 'DevOps Engineer', color: '#7c3aed' }
    ];

    defaultMembers.forEach((dm) => {
      const key = dm.name.toLowerCase().trim();
      memberMap.set(key, {
        id: dm.id,
        name: dm.name,
        role: dm.role,
        color: dm.color,
        assignedProjects: new Set(),
        assignedBoards: new Set()
      });
    });

    // Parse member data from board definitions
    activeProgramBoards.forEach((board) => {
      const projName = boardMap.get(board.id)?.projectName || 'Project';
      if (board.members && Array.isArray(board.members)) {
        board.members.forEach((m) => {
          if (!m || !m.name) return;
          const key = m.name.toLowerCase().trim();
          const uniqueId = `mem_${key.replace(/[^a-z0-9]/gi, '_')}`;
          const existing = memberMap.get(key) || {
            id: uniqueId,
            name: m.name,
            role: m.role || 'Team Member',
            color: m.color || '#4f46e5',
            assignedProjects: new Set(),
            assignedBoards: new Set()
          };
          existing.assignedProjects.add(projName);
          existing.assignedBoards.add(board.name);
          memberMap.set(key, existing);
        });
      }
    });

    // Also scan cards to attach projects
    activeProgramCards.forEach((card) => {
      const colInfo = columnMap.get(card.columnId);
      if (!colInfo) return;
      const bInfo = boardMap.get(colInfo.boardId);
      if (!bInfo) return;

      const cardMembers = [
        ...(card.assignee ? [card.assignee] : []),
        ...(card.raciResponsible || []),
        ...(card.raciAccountable || []),
        ...(card.raciConsulted || []),
        ...(card.raciInformed || [])
      ];

      cardMembers.forEach((mName) => {
        if (!mName) return;
        const key = mName.toLowerCase().trim();
        const uniqueId = `mem_${key.replace(/[^a-z0-9]/gi, '_')}`;
        let existing = memberMap.get(key);
        if (!existing) {
          existing = {
            id: uniqueId,
            name: mName,
            role: 'Software Engineer',
            color: '#4f46e5',
            assignedProjects: new Set(),
            assignedBoards: new Set()
          };
          memberMap.set(key, existing);
        }
        existing.assignedProjects.add(bInfo.projectName);
        existing.assignedBoards.add(bInfo.boardName);
      });
    });

    return Array.from(memberMap.values());
  }, [activeProgramBoards, activeProgramCards, boardMap, columnMap]);

  // Compute detailed workload statistics for each team member
  const globalWorkloadMatrix = useMemo(() => {
    return globalMembersList.map((member) => {
      const memberNameLower = member.name.toLowerCase();

      // Cards assigned or involved
      const assignedCards: Array<{
        card: Card;
        raciType: 'R' | 'A' | 'C' | 'I' | 'Assignee';
        projectName: string;
        boardName: string;
        columnName: string;
        isDone: boolean;
      }> = [];

      let totalSP = 0;
      let activeSP = 0;
      let doneSP = 0;

      let totalTasks = 0;
      let activeTasks = 0;
      let doneTasks = 0;

      let responsibleCount = 0;
      let accountableCount = 0;

      activeProgramCards.forEach((card) => {
        const colInfo = columnMap.get(card.columnId);
        if (!colInfo) return;
        const bInfo = boardMap.get(colInfo.boardId);
        if (!bInfo) return;

        let raciType: 'R' | 'A' | 'C' | 'I' | 'Assignee' | null = null;

        if (card.assignee && card.assignee.toLowerCase() === memberNameLower) {
          raciType = 'Assignee';
        } else if (card.raciResponsible?.some((r) => r.toLowerCase() === memberNameLower)) {
          raciType = 'R';
          responsibleCount++;
        } else if (card.raciAccountable?.some((r) => r.toLowerCase() === memberNameLower)) {
          raciType = 'A';
          accountableCount++;
        } else if (card.raciConsulted?.some((r) => r.toLowerCase() === memberNameLower)) {
          raciType = 'C';
        } else if (card.raciInformed?.some((r) => r.toLowerCase() === memberNameLower)) {
          raciType = 'I';
        }

        if (raciType) {
          const sp = card.storyPoints || 1;
          totalTasks++;
          totalSP += sp;

          if (colInfo.isDone) {
            doneTasks++;
            doneSP += sp;
          } else {
            activeTasks++;
            activeSP += sp;
          }

          assignedCards.push({
            card,
            raciType,
            projectName: bInfo.projectName,
            boardName: bInfo.boardName,
            columnName: colInfo.name,
            isDone: colInfo.isDone
          });
        }
      });

      // Workload Status Evaluation
      let status: 'optimal' | 'near_limit' | 'overloaded' | 'available' = 'optimal';
      let statusLabel = 'Optimal Load';
      let statusColor = 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800';

      if (activeSP > 18 || activeTasks >= 6) {
        status = 'overloaded';
        statusLabel = 'Overloaded / High Risk';
        statusColor = 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800';
      } else if (activeSP >= 12 || activeTasks >= 4) {
        status = 'near_limit';
        statusLabel = 'Near Capacity';
        statusColor = 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800';
      } else if (activeSP < 4 && activeTasks <= 1) {
        status = 'available';
        statusLabel = 'Capacity Available';
        statusColor = 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800';
      }

      return {
        member,
        totalTasks,
        activeTasks,
        doneTasks,
        totalSP,
        activeSP,
        doneSP,
        responsibleCount,
        accountableCount,
        status,
        statusLabel,
        statusColor,
        assignedCards
      };
    });
  }, [globalMembersList, activeProgramCards, columnMap, boardMap]);

  // Filter workload list based on search and role filters
  const filteredWorkload = useMemo(() => {
    return globalWorkloadMatrix.filter((item) => {
      const matchesSearch =
        !searchMember ||
        item.member.name.toLowerCase().includes(searchMember.toLowerCase()) ||
        (item.member.role && item.member.role.toLowerCase().includes(searchMember.toLowerCase()));

      if (!matchesSearch) return false;

      if (roleFilter === 'all') return true;
      return item.assignedCards.some((c) => c.raciType === roleFilter);
    });
  }, [globalWorkloadMatrix, searchMember, roleFilter]);

  // Portfolio Totals
  const totalProgramCardsCount = activeProgramCards.length;
  const totalProgramSP = useMemo(() => activeProgramCards.reduce((acc, c) => acc + (c.storyPoints || 1), 0), [activeProgramCards]);
  const completedProgramCards = useMemo(() => activeProgramCards.filter((c) => columnMap.get(c.columnId)?.isDone), [activeProgramCards, columnMap]);
  const completedProgramSP = useMemo(() => completedProgramCards.reduce((acc, c) => acc + (c.storyPoints || 1), 0), [completedProgramCards]);
  const programCompletionPct = totalProgramSP > 0 ? Math.round((completedProgramSP / totalProgramSP) * 100) : 0;

  const overloadedCount = useMemo(() => globalWorkloadMatrix.filter((m) => m.status === 'overloaded').length, [globalWorkloadMatrix]);
  const optimalCount = useMemo(() => globalWorkloadMatrix.filter((m) => m.status === 'optimal' || m.status === 'near_limit').length, [globalWorkloadMatrix]);
  const availableCount = useMemo(() => globalWorkloadMatrix.filter((m) => m.status === 'available').length, [globalWorkloadMatrix]);

  return (
    <div className="col-span-12 grid grid-cols-12 gap-6 overflow-y-auto pr-1 h-full pb-10">
      {/* HEADER BAR: Program Portfolio & Scope Filter */}
      <div className="col-span-12 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-600 text-white rounded-xl shadow-md shadow-indigo-600/20 shrink-0">
              <Building2 size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-md">
                  Global Portfolio Level
                </span>
                <span className="text-xs text-slate-400">| Enterprise Program View</span>
              </div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white font-display mt-0.5">
                Program Overview & Cross-Project Governance
              </h2>
            </div>
          </div>

          {/* Dropdown Multi-Select Control for Program Projects */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsProjectDropdownOpen(!isProjectDropdownOpen)}
              className="px-4 py-2 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-900 dark:text-indigo-200 border border-indigo-200/80 dark:border-indigo-800 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-xs"
            >
              <FolderGit2 size={15} className="text-indigo-600 dark:text-indigo-400" />
              <span>
                Program Projects ({selectedProjectIds.length}/{projects.length})
              </span>
              {isProjectDropdownOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            {/* Dropdown Menu Overlay */}
            <AnimatePresence>
              {isProjectDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 md:right-0 left-0 md:left-auto mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 px-1">
                    <span className="text-xs font-black text-slate-800 dark:text-slate-200 font-display">
                      Select Program Scope
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={selectAllProjects}
                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 px-1.5 py-0.5 rounded hover:bg-indigo-50 dark:hover:bg-indigo-950/50 cursor-pointer"
                      >
                        Select All
                      </button>
                      <span className="text-slate-300 dark:text-slate-700">•</span>
                      <button
                        onClick={deselectAllProjects}
                        className="text-[10px] font-bold text-slate-500 hover:text-slate-700 dark:text-slate-400 px-1.5 py-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  </div>

                  <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                    {projects.map((proj) => {
                      const isSelected = selectedProjectIds.includes(proj.id);
                      const projBoardsCount = boards.filter((b) => b.projectId === proj.id).length;

                      return (
                        <div
                          key={proj.id}
                          onClick={() => toggleProjectSelection(proj.id)}
                          className={`flex items-center justify-between p-2 rounded-xl text-xs font-medium transition-all cursor-pointer select-none ${
                            isSelected
                              ? 'bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-950 dark:text-indigo-200'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                                isSelected
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800'
                              }`}
                            >
                              {isSelected && <Check size={11} strokeWidth={3} />}
                            </div>
                            <span className="font-bold">{proj.name}</span>
                          </div>

                          <span className="text-[10px] font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-500 dark:text-slate-400">
                            {projBoardsCount} {projBoardsCount === 1 ? 'board' : 'boards'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Selected Projects Tags Bar */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mr-1">
            <Filter size={13} className="text-indigo-600" /> Selected Scope:
          </span>

          {projects
            .filter((p) => selectedProjectIds.includes(p.id))
            .map((proj) => (
              <span
                key={proj.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/80"
              >
                <FolderGit2 size={12} className="text-indigo-600" />
                <span>{proj.name}</span>
                {selectedProjectIds.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleProjectSelection(proj.id);
                    }}
                    className="hover:text-rose-600 transition-colors cursor-pointer rounded-full p-0.5"
                    title="Remove project from scope"
                  >
                    <X size={11} />
                  </button>
                )}
              </span>
            ))}
        </div>
      </div>

      {/* KPI METRIC CARDS (4 Columns) */}
      <div className="col-span-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Active Projects & Boards */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider font-mono">
              Selected Projects
            </span>
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-xl">
              <FolderGit2 size={18} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-display">
              {selectedProjectIds.length} <span className="text-xs font-normal text-slate-400">/ {projects.length}</span>
            </span>
            <span className="text-xs text-indigo-600 dark:text-indigo-400 font-bold">
              ({activeProgramBoards.length} Active Boards)
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Filtered scope across workspace projects</p>
        </div>

        {/* KPI 2: Total Program Velocity & SP */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider font-mono">
              Program Story Points
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <Zap size={18} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-display">
              {completedProgramSP} <span className="text-xs font-normal text-slate-400">/ {totalProgramSP} SP</span>
            </span>
            <span className="text-xs text-emerald-600 font-bold font-mono">{programCompletionPct}%</span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{ width: `${programCompletionPct}%` }} />
          </div>
        </div>

        {/* KPI 3: Total Tasks across Program */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider font-mono">
              Program Deliverables
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-xl">
              <Layers size={18} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-display">
              {completedProgramCards.length} <span className="text-xs font-normal text-slate-400">/ {totalProgramCardsCount} Tasks</span>
            </span>
            <span className="text-xs text-slate-500 font-medium">Done</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Cards across all selected sprint boards</p>
        </div>

        {/* KPI 4: Team Resource Risk */}
        <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider font-mono">
              Resource Workload Status
            </span>
            <div className="p-2 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-xl">
              <Users size={18} />
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold">
            <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1">
              <AlertTriangle size={13} /> {overloadedCount} Overloaded
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckCircle2 size={13} /> {optimalCount} Optimal
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{globalMembersList.length} total team members tracked</p>
        </div>
      </div>

      {/* GLOBAL RESOURCE WORKLOAD MATRIX SECTION (Full Width) */}
      <div className="col-span-12 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
        {/* Workload Header & Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-lg">
                <Users size={18} />
              </div>
              <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
                Global Resource Workload Matrix
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Cross-project & cross-board capacity tracking for all assigned team members in the Program
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Search member */}
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search member or role..."
                value={searchMember}
                onChange={(e) => setSearchMember(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 w-48 text-slate-800 dark:text-slate-200"
              />
            </div>

            {/* RACI Role Filter */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
              {(['all', 'R', 'A', 'C', 'I'] as const).map((role) => (
                <button
                  key={role}
                  onClick={() => setRoleFilter(role)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    roleFilter === role
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {role === 'all' ? 'All Roles' : role}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Global Workload Matrix Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-mono text-[11px] uppercase tracking-wider">
                <th className="py-3 px-3 font-bold">Team Member</th>
                <th className="py-3 px-3 font-bold">Assigned Projects</th>
                <th className="py-3 px-3 font-bold text-center">Active Tasks</th>
                <th className="py-3 px-3 font-bold text-center">Active SP</th>
                <th className="py-3 px-3 font-bold text-center">RACI Split (R / A)</th>
                <th className="py-3 px-3 font-bold">Capacity Status</th>
                <th className="py-3 px-3 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredWorkload.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No team members match your search criteria.
                  </td>
                </tr>
              ) : (
                filteredWorkload.map((item) => {
                  const { member, totalTasks, activeTasks, activeSP, responsibleCount, accountableCount, statusLabel, statusColor, assignedCards } = item;
                  const isExpanded = expandedMemberId === member.id;

                  const projectsList = Array.from(member.assignedProjects);

                  return (
                    <React.Fragment key={member.id}>
                      <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                        {/* Member Name & Role */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2.5">
                            <div
                              className="w-8 h-8 rounded-full text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs"
                              style={{ backgroundColor: member.color || '#4f46e5' }}
                            >
                              {member.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <span className="font-bold text-slate-900 dark:text-white block font-display">
                                {member.name}
                              </span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                                {member.role || 'Software Engineer'}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Projects badges */}
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1 flex-wrap max-w-[200px]">
                            {projectsList.length > 0 ? (
                              projectsList.map((pName, pIdx) => (
                                <span
                                  key={pIdx}
                                  className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 whitespace-nowrap"
                                >
                                  {pName}
                                </span>
                              ))
                            ) : (
                              <span className="text-[10px] text-slate-400 italic">Unassigned</span>
                            )}
                          </div>
                        </td>

                        {/* Active Tasks */}
                        <td className="py-3 px-3 text-center">
                          <span className="font-extrabold text-slate-900 dark:text-white text-sm font-mono">
                            {activeTasks}
                          </span>
                          <span className="text-[10px] text-slate-400 block">/ {totalTasks} total</span>
                        </td>

                        {/* Active Story Points */}
                        <td className="py-3 px-3 text-center">
                          <span className="font-extrabold text-indigo-600 dark:text-indigo-400 text-sm font-mono">
                            {activeSP} SP
                          </span>
                          {/* Mini Progress Bar */}
                          <div className="w-16 h-1 bg-slate-100 dark:bg-slate-800 rounded-full mx-auto mt-1 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                activeSP > 18 ? 'bg-rose-500' : activeSP >= 12 ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.min(100, (activeSP / 20) * 100)}%` }}
                            />
                          </div>
                        </td>

                        {/* RACI Split */}
                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <span className="px-1.5 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-mono text-[10px] font-bold rounded">
                              R: {responsibleCount}
                            </span>
                            <span className="px-1.5 py-0.5 bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-mono text-[10px] font-bold rounded">
                              A: {accountableCount}
                            </span>
                          </div>
                        </td>

                        {/* Capacity Status */}
                        <td className="py-3 px-3">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${statusColor}`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                            {statusLabel}
                          </span>
                        </td>

                        {/* Expand Details button */}
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={() => setExpandedMemberId(isExpanded ? null : member.id)}
                            className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-lg text-xs transition-all cursor-pointer inline-flex items-center gap-1"
                          >
                            <span>{assignedCards.length} Cards</span>
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                          </button>
                        </td>
                      </tr>

                      {/* Expanded Accordion: Cross-Board Assigned Cards Detail */}
                      {isExpanded && (
                        <tr className="bg-slate-50/90 dark:bg-slate-800/50">
                          <td colSpan={7} className="p-4">
                            <div className="space-y-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-2xs">
                              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                                <h5 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2 font-display">
                                  <Layers size={14} className="text-indigo-600" />
                                  Cards Assigned to {member.name} Across All Boards ({assignedCards.length})
                                </h5>
                                <span className="text-[10px] text-slate-400">Click card title to view full details</span>
                              </div>

                              {assignedCards.length === 0 ? (
                                <p className="text-xs text-slate-400 py-2">No active cards currently assigned in this program scope.</p>
                              ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                  {assignedCards.map(({ card, raciType, projectName, boardName, columnName, isDone }) => (
                                    <div
                                      key={card.id}
                                      onClick={() => onOpenCardDetails && onOpenCardDetails(card)}
                                      className="p-3 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 rounded-xl hover:border-indigo-500 transition-all cursor-pointer flex flex-col justify-between gap-2"
                                    >
                                      <div>
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                          <span className="text-[9px] font-mono font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-1.5 py-0.5 rounded">
                                            {projectName} • {boardName}
                                          </span>
                                          <span
                                            className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold ${
                                              isDone
                                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                                : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                                            }`}
                                          >
                                            {columnName}
                                          </span>
                                        </div>

                                        <h6 className="text-xs font-bold text-slate-800 dark:text-slate-200 hover:text-indigo-600 line-clamp-1">
                                          {card.title}
                                        </h6>
                                      </div>

                                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-200/50 dark:border-slate-700/50">
                                        <span className="font-mono">RACI: <strong className="text-indigo-600">{raciType}</strong></span>
                                        <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{card.storyPoints || 1} SP</span>
                                        {card.dueDate && (
                                          <span className="flex items-center gap-1 text-slate-400">
                                            <Calendar size={11} /> {card.dueDate}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PROGRAM ROADMAP & PROJECT COMPARISON CARDS */}
      <div className="col-span-12 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <TrendingUp size={18} />
            </div>
            <h3 className="text-base font-black text-slate-900 dark:text-white font-display">
              Program Project Roadmap & Delivery Health
            </h3>
          </div>
          <span className="text-xs text-slate-400">Multi-project portfolio alignment</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects
            .filter((p) => selectedProjectIds.includes(p.id))
            .map((proj) => {
              const projBoards = boards.filter((b) => b.projectId === proj.id);
              const projBoardIds = projBoards.map((b) => b.id);
              const projCols = allColumns.filter((c) => projBoardIds.includes(c.boardId));
              const projColIds = projCols.map((c) => c.id);
              const projCards = allCards.filter((c) => projColIds.includes(c.columnId));

              const totalSP = projCards.reduce((acc, c) => acc + (c.storyPoints || 1), 0);
              const doneCards = projCards.filter((c) => columnMap.get(c.columnId)?.isDone);
              const doneSP = doneCards.reduce((acc, c) => acc + (c.storyPoints || 1), 0);
              const pct = totalSP > 0 ? Math.round((doneSP / totalSP) * 100) : 0;

              return (
                <div
                  key={proj.id}
                  className="p-5 bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 rounded-2xl space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-md">
                        {projBoards.length} {projBoards.length === 1 ? 'Sprint Board' : 'Sprint Boards'}
                      </span>
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 size={13} /> On Track
                      </span>
                    </div>

                    <h4 className="text-sm font-extrabold text-slate-900 dark:text-white font-display">
                      {proj.name}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {proj.description || 'Enterprise project module for SmartPM workspace.'}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">Completion</span>
                      <span className="font-extrabold text-slate-900 dark:text-white font-mono">
                        {doneSP} / {totalSP} SP ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-600 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                    </div>

                    {projBoards.length > 0 && onSelectProject && (
                      <button
                        onClick={() => {
                          onSelectProject(proj.id);
                        }}
                        className="w-full mt-2 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-500 text-indigo-600 dark:text-indigo-400 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs"
                      >
                        <span>Open Project Boards</span>
                        <ArrowRight size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};
