import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  SlidersHorizontal,
  Layers,
  Calendar,
  Flag,
  User,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronRight,
  Plus,
  Download,
  Trash2,
  Edit3,
  Tag,
  CheckSquare,
  Square,
  Sparkles,
  RefreshCw,
  FolderKanban,
  Check,
  X,
  Eye
} from 'lucide-react';
import { Card as CardType, Column as ColumnType, TeamMember, Subtask } from '../types.ts';

interface TableViewProps {
  cards: CardType[];
  columns: ColumnType[];
  subtasks: Subtask[];
  members: TeamMember[];
  onOpenCardDetails: (card: CardType) => void;
  onUpdateCard: (cardId: string, updates: Partial<CardType>) => Promise<void>;
  onMoveCard: (cardId: string, destColId: string, destIndex: number) => Promise<void>;
  onDeleteCard: (cardId: string) => Promise<void>;
  onAddCard?: (columnId: string, title: string) => Promise<void>;
  boardName?: string;
}

type GroupByOption = 'sprint' | 'epic' | 'status' | 'priority' | 'owner' | 'none';
type SortField = 'id' | 'title' | 'sprint' | 'epic' | 'priority' | 'status' | 'owner' | 'dueDate' | 'storyPoints';
type SortDirection = 'asc' | 'desc';

export const TableView: React.FC<TableViewProps> = ({
  cards,
  columns,
  subtasks,
  members,
  onOpenCardDetails,
  onUpdateCard,
  onMoveCard,
  onDeleteCard,
  onAddCard,
  boardName = 'Board'
}) => {
  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSprint, setSelectedSprint] = useState<string>('all');
  const [selectedEpic, setSelectedEpic] = useState<string>('all');
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [selectedColumn, setSelectedColumn] = useState<string>('all');
  const [selectedOwner, setSelectedOwner] = useState<string>('all');
  const [p0Only, setP0Only] = useState(false);
  const [blockedOnly, setBlockedOnly] = useState(false);

  // Grouping & Sorting States
  const [groupBy, setGroupBy] = useState<GroupByOption>('sprint');
  const [sortField, setSortField] = useState<SortField>('sprint');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Helper functions to parse metadata from cards
  const extractCardMeta = (card: CardType) => {
    // 1. Task ID: from explicit card.taskId, or "[GOV-001] Title", or tags
    let taskId = card.taskId || '';
    if (!taskId) {
      const idMatch = card.title.match(/\[([A-Z0-9_\-]+)\]/);
      if (idMatch) {
        taskId = idMatch[1];
      } else {
        const tagId = card.tags?.find(t => /^[A-Z]{2,6}-\d{3,4}$/.test(t));
        if (tagId) taskId = tagId;
      }
    }

    // Clean title without [ID]
    const cleanTitle = card.title.replace(/^\[[A-Z0-9_\-]+\]\s*/, '');

    // 2. Sprint (e.g. W00, W01, DEC, JAN, FEB, MAR, APR, MAY, JUN)
    let sprint = card.sprint || '';
    if (!sprint) {
      const sprintTag = card.tags?.find(t => /^W\d{2}$/i.test(t) || /^(DEC|JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV)/i.test(t));
      if (sprintTag) {
        sprint = sprintTag.toUpperCase();
      } else {
        const descSprintMatch = card.description?.match(/\*\*Sprint:\*\*\s*([A-Za-z0-9–\s]+)/);
        if (descSprintMatch) {
          sprint = descSprintMatch[1].split(' ')[0].trim().toUpperCase();
        }
      }
    }
    if (!sprint) sprint = 'No Sprint';

    // 3. Epic (e.g. GOV, PROD, TECH, BUS, FUND, OPS, SEC, COMM, LEGAL, CUSTOMER, MEASURE, SALES, FIN, GATE)
    let epic = card.epic || '';
    if (!epic) {
      const epicDescMatch = card.description?.match(/\*\*Epic:\*\*\s*([A-Za-z0-9_\-]+)/);
      if (epicDescMatch) {
        epic = epicDescMatch[1].trim().toUpperCase();
      } else {
        const knownEpics = ['GOV', 'PROD', 'TECH', 'BUS', 'FUND', 'OPS', 'SEC', 'COMM', 'LEGAL', 'CUSTOMER', 'MEASURE', 'SALES', 'FIN', 'GATE'];
        const foundEpic = card.tags?.find(t => knownEpics.includes(t.toUpperCase()));
        if (foundEpic) epic = foundEpic.toUpperCase();
      }
    }
    if (!epic) epic = 'General';

    // 4. Priority (P0, P1, P2, P3)
    let priority = card.priority || '';
    if (!priority) {
      const prioTag = card.tags?.find(t => /^P[0-3]$/i.test(t));
      if (prioTag) {
        priority = prioTag.toUpperCase();
      } else {
        const descPrioMatch = card.description?.match(/\*\*Priority:\*\*\s*(P[0-3])/i);
        if (descPrioMatch) {
          priority = descPrioMatch[1].toUpperCase();
        } else if (card.difficulty === 'Hard') {
          priority = 'P0';
        } else if (card.difficulty === 'Medium') {
          priority = 'P1';
        } else {
          priority = 'P2';
        }
      }
    }

    // 5. Initiative & DoD & Dependency Note
    let initiative = card.initiative || '';
    if (!initiative) {
      const initMatch = card.description?.match(/\*\*Initiative:\*\*\s*([^\n|]+)/);
      if (initMatch) initiative = initMatch[1].trim();
    }

    let dod = card.dod || '';
    if (!dod) {
      const dodMatch = card.description?.match(/\*\*Definition of Done:\*\*\s*([^\n|]+)/);
      if (dodMatch) dod = dodMatch[1].trim();
    }

    let note = card.dependencyNote || '';
    if (!note) {
      const noteMatch = card.description?.match(/\*\*Dependency \/ Note:\*\*\s*([^\n]+)/);
      if (noteMatch) note = noteMatch[1].trim();
    }

    // 6. Subtask progress
    const cardSubs = subtasks.filter(s => s.cardId === card.id);
    const subTotal = cardSubs.length;
    const subDone = cardSubs.filter(s => s.isCompleted).length;

    // 7. Column Name
    const column = columns.find(c => c.id === card.columnId);
    const columnName = column?.name || 'Unassigned';
    const isDone = column ? (column.position === columns.length - 1 || column.name.toLowerCase().includes('done')) : false;
    const isBlocked = column ? column.name.toLowerCase().includes('blocked') : false;

    // 8. Responsible Member
    const responsible = members.find(m => m.id === card.responsibleId);

    return {
      taskId,
      cleanTitle,
      sprint,
      epic,
      priority,
      initiative,
      dod,
      note,
      subTotal,
      subDone,
      column,
      columnName,
      isDone,
      isBlocked,
      responsible
    };
  };

  // Collect all unique Sprints and Epics for filter dropdowns
  const { allSprints, allEpics } = useMemo(() => {
    const sprintsSet = new Set<string>();
    const epicsSet = new Set<string>();

    cards.forEach(card => {
      const meta = extractCardMeta(card);
      if (meta.sprint && meta.sprint !== 'No Sprint') sprintsSet.add(meta.sprint);
      if (meta.epic) epicsSet.add(meta.epic);
    });

    return {
      allSprints: Array.from(sprintsSet),
      allEpics: Array.from(epicsSet)
    };
  }, [cards, subtasks, columns]);

  // Unique Members list for dropdown
  const uniqueMembers = useMemo(() => {
    const map = new Map<string, any>();
    members.forEach((m, idx) => {
      if (m) {
        const id = m.id || `m_${idx}`;
        if (!map.has(id)) map.set(id, { ...m, id });
      }
    });
    return Array.from(map.values());
  }, [members]);

  // Filter Cards
  const filteredCards = useMemo(() => {
    return cards.filter(card => {
      const meta = extractCardMeta(card);

      // Search term
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchesTitle = card.title.toLowerCase().includes(query);
        const matchesDesc = card.description?.toLowerCase().includes(query);
        const matchesId = meta.taskId.toLowerCase().includes(query);
        const matchesEpic = meta.epic.toLowerCase().includes(query);
        const matchesInitiative = meta.initiative.toLowerCase().includes(query);
        const matchesDoD = meta.dod.toLowerCase().includes(query);
        const matchesTags = card.tags?.some(t => t.toLowerCase().includes(query));

        if (!matchesTitle && !matchesDesc && !matchesId && !matchesEpic && !matchesInitiative && !matchesDoD && !matchesTags) {
          return false;
        }
      }

      // Sprint filter
      if (selectedSprint !== 'all' && meta.sprint !== selectedSprint) {
        return false;
      }

      // Epic filter
      if (selectedEpic !== 'all' && meta.epic !== selectedEpic) {
        return false;
      }

      // Priority filter
      if (selectedPriority !== 'all' && meta.priority !== selectedPriority) {
        return false;
      }

      // Column filter
      if (selectedColumn !== 'all' && card.columnId !== selectedColumn) {
        return false;
      }

      // Owner filter
      if (selectedOwner !== 'all' && card.responsibleId !== selectedOwner) {
        return false;
      }

      // P0 Quick Filter
      if (p0Only && meta.priority !== 'P0') {
        return false;
      }

      // Blocked Quick Filter
      if (blockedOnly && !meta.isBlocked) {
        return false;
      }

      return true;
    });
  }, [cards, searchTerm, selectedSprint, selectedEpic, selectedPriority, selectedColumn, selectedOwner, p0Only, blockedOnly, subtasks, columns]);

  // Sort helper
  const sortCardsList = (list: CardType[]) => {
    return [...list].sort((a, b) => {
      const metaA = extractCardMeta(a);
      const metaB = extractCardMeta(b);

      let compare = 0;
      switch (sortField) {
        case 'id':
          compare = (metaA.taskId || a.id).localeCompare(metaB.taskId || b.id, undefined, { numeric: true });
          break;
        case 'title':
          compare = metaA.cleanTitle.localeCompare(metaB.cleanTitle);
          break;
        case 'sprint':
          compare = (a.dueDate || '').localeCompare(b.dueDate || '') || metaA.sprint.localeCompare(metaB.sprint);
          break;
        case 'epic':
          compare = metaA.epic.localeCompare(metaB.epic);
          break;
        case 'priority': {
          const prioWeight: Record<string, number> = { P0: 4, P1: 3, P2: 2, P3: 1 };
          compare = (prioWeight[metaB.priority] || 0) - (prioWeight[metaA.priority] || 0);
          break;
        }
        case 'status': {
          const posA = metaA.column?.position ?? 999;
          const posB = metaB.column?.position ?? 999;
          compare = posA - posB;
          break;
        }
        case 'owner': {
          const nameA = metaA.responsible?.name || '';
          const nameB = metaB.responsible?.name || '';
          compare = nameA.localeCompare(nameB);
          break;
        }
        case 'dueDate':
          compare = (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
          break;
        case 'storyPoints':
          compare = (a.storyPoints || 0) - (b.storyPoints || 0);
          break;
        default:
          compare = a.position - b.position;
      }

      return sortDirection === 'asc' ? compare : -compare;
    });
  };

  // Grouping
  const groupedCards = useMemo(() => {
    if (groupBy === 'none') {
      return [{ id: 'all', title: 'Svi Zadaci (All Tasks)', cards: sortCardsList(filteredCards) }];
    }

    const groupsMap = new Map<string, { id: string; title: string; cards: CardType[]; meta?: any }>();

    filteredCards.forEach(card => {
      const meta = extractCardMeta(card);
      let groupKey = '';
      let groupTitle = '';

      switch (groupBy) {
        case 'sprint':
          groupKey = meta.sprint;
          groupTitle = `Sprint ${meta.sprint}`;
          break;
        case 'epic':
          groupKey = meta.epic;
          groupTitle = `Epic [${meta.epic}]`;
          break;
        case 'status':
          groupKey = meta.column?.id || 'unassigned';
          groupTitle = meta.columnName;
          break;
        case 'priority':
          groupKey = meta.priority;
          groupTitle = `Priority ${meta.priority}`;
          break;
        case 'owner':
          groupKey = meta.responsible?.id || 'unassigned';
          groupTitle = meta.responsible ? `${meta.responsible.name} (${meta.responsible.role})` : 'Nedodeljeno (Unassigned)';
          break;
      }

      if (!groupsMap.has(groupKey)) {
        groupsMap.set(groupKey, {
          id: groupKey,
          title: groupTitle,
          cards: []
        });
      }
      groupsMap.get(groupKey)!.cards.push(card);
    });

    // Convert map to sorted array of groups
    const result = Array.from(groupsMap.values()).map(g => ({
      ...g,
      cards: sortCardsList(g.cards)
    }));

    // Sort group headers logically
    if (groupBy === 'sprint') {
      result.sort((a, b) => {
        const firstCardA = a.cards[0]?.dueDate || '';
        const firstCardB = b.cards[0]?.dueDate || '';
        return firstCardA.localeCompare(firstCardB);
      });
    } else if (groupBy === 'priority') {
      const prioOrder = ['P0', 'P1', 'P2', 'P3'];
      result.sort((a, b) => prioOrder.indexOf(a.id) - prioOrder.indexOf(b.id));
    } else if (groupBy === 'status') {
      result.sort((a, b) => {
        const colA = columns.find(c => c.id === a.id);
        const colB = columns.find(c => c.id === b.id);
        return (colA?.position ?? 99) - (colB?.position ?? 99);
      });
    }

    return result;
  }, [filteredCards, groupBy, sortField, sortDirection, columns, members]);

  // Handle Sort Click
  const handleSortClick = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Toggle Collapse of a Group
  const toggleGroupCollapse = (groupId: string) => {
    setCollapsedGroups(prev => ({
      ...prev,
      [groupId]: !prev[groupId]
    }));
  };

  // Collapse / Expand All
  const areAllCollapsed = groupedCards.every(g => collapsedGroups[g.id]);
  const toggleAllCollapse = () => {
    if (areAllCollapsed) {
      setCollapsedGroups({});
    } else {
      const all: Record<string, boolean> = {};
      groupedCards.forEach(g => {
        all[g.id] = true;
      });
      setCollapsedGroups(all);
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ['Task ID', 'Sprint', 'Epic', 'Initiative', 'Task Title', 'Priority', 'Status', 'Owner', 'Due Date', 'Story Points', 'Definition of Done', 'Dependency/Note'];
    const rows = filteredCards.map(c => {
      const meta = extractCardMeta(c);
      return [
        `"${meta.taskId}"`,
        `"${meta.sprint}"`,
        `"${meta.epic}"`,
        `"${meta.initiative.replace(/"/g, '""')}"`,
        `"${meta.cleanTitle.replace(/"/g, '""')}"`,
        `"${meta.priority}"`,
        `"${meta.columnName}"`,
        `"${meta.responsible?.name || 'Unassigned'}"`,
        `"${c.dueDate || ''}"`,
        `"${c.storyPoints || ''}"`,
        `"${meta.dod.replace(/"/g, '""')}"`,
        `"${meta.note.replace(/"/g, '""')}"`
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${boardName.replace(/[^a-z0-9]/gi, '_')}_tasks_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Reset all filters
  const hasActiveFilters = searchTerm || selectedSprint !== 'all' || selectedEpic !== 'all' || selectedPriority !== 'all' || selectedColumn !== 'all' || selectedOwner !== 'all' || p0Only || blockedOnly;

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedSprint('all');
    setSelectedEpic('all');
    setSelectedPriority('all');
    setSelectedColumn('all');
    setSelectedOwner('all');
    setP0Only(false);
    setBlockedOnly(false);
  };

  // Metrics Bar
  const metrics = useMemo(() => {
    const total = cards.length;
    let p0 = 0;
    let blocked = 0;
    let done = 0;
    let inProgress = 0;
    let totalSP = 0;

    cards.forEach(c => {
      const meta = extractCardMeta(c);
      if (meta.priority === 'P0') p0++;
      if (meta.isBlocked) blocked++;
      if (meta.isDone) done++;
      if (meta.column?.name.toLowerCase().includes('progress')) inProgress++;
      totalSP += c.storyPoints || 0;
    });

    return { total, p0, blocked, done, inProgress, totalSP };
  }, [cards, columns, subtasks]);

  return (
    <div id="table-view-container" className="col-span-12 flex flex-col gap-4 overflow-hidden h-full">
      {/* 1. TOP METRICS & QUICK SUMMARY BAR */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 shadow-2xs flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200/60 dark:border-slate-700">
            <FolderKanban size={15} className="text-indigo-600 dark:text-indigo-400" />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{boardName}</span>
            <span className="text-xs bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-mono font-bold px-2 py-0.5 rounded-md">
              {metrics.total} zadataka
            </span>
          </div>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />

          {/* Quick Metrics Badges */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/60 dark:border-rose-800 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              P0 Kritično: {metrics.p0}
            </span>

            {metrics.blocked > 0 && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800 flex items-center gap-1.5">
                <AlertCircle size={12} className="text-amber-500" />
                Blocked: {metrics.blocked}
              </span>
            )}

            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800 flex items-center gap-1.5">
              <CheckCircle2 size={12} className="text-emerald-500" />
              Done: {metrics.done}/{metrics.total} ({metrics.total > 0 ? Math.round((metrics.done / metrics.total) * 100) : 0}%)
            </span>

            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              ⚡ {metrics.totalSP} SP ukupno
            </span>
          </div>
        </div>

        {/* Right side: CSV Export & Action */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
            title="Izvezi trenutno filtrirane zadatke u CSV format"
          >
            <Download size={13} className="text-indigo-600 dark:text-indigo-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 2. ADVANCED FILTERS & CONTROLS BAR */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs space-y-3 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            <input
              type="text"
              placeholder="Pretraži zadatke po nazivu, ID-ju (npr. GOV-001), opisu ili DoD..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer p-0.5"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Group By Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono flex items-center gap-1">
              <Layers size={13} className="text-indigo-600 dark:text-indigo-400" /> Grupiši po:
            </span>
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800">
              {(
                [
                  { key: 'sprint', label: 'Sprint' },
                  { key: 'epic', label: 'Epic' },
                  { key: 'status', label: 'Status' },
                  { key: 'priority', label: 'Prioritet' },
                  { key: 'owner', label: 'Owner' },
                  { key: 'none', label: 'Bez grupisanja' }
                ] as const
              ).map(opt => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setGroupBy(opt.key)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    groupBy === opt.key
                      ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleAllCollapse}
              className="text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer transition-all shrink-0"
              title={areAllCollapsed ? 'Proširi sve grupe' : 'Skupi sve grupe'}
            >
              {areAllCollapsed ? '▶ Proširi sve' : '▼ Skupi sve'}
            </button>
          </div>
        </div>

        {/* Filter Dropdowns Row */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-1.5">
            <Filter size={13} className="text-slate-400" />
            <span className="font-bold text-slate-500 dark:text-slate-400 text-[11px] uppercase tracking-wider font-mono">Filteri:</span>
          </div>

          {/* Sprint Filter */}
          <select
            value={selectedSprint}
            onChange={e => setSelectedSprint(e.target.value)}
            className="text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="all">Svi Sprintevi (All Sprints)</option>
            {allSprints.map(s => (
              <option key={s} value={s}>
                Sprint {s}
              </option>
            ))}
          </select>

          {/* Epic Filter */}
          <select
            value={selectedEpic}
            onChange={e => setSelectedEpic(e.target.value)}
            className="text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="all">Svi Epici (All Epics)</option>
            {allEpics.map(ep => (
              <option key={ep} value={ep}>
                Epic: {ep}
              </option>
            ))}
          </select>

          {/* Priority Filter */}
          <select
            value={selectedPriority}
            onChange={e => setSelectedPriority(e.target.value)}
            className="text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="all">Svi Prioriteti</option>
            <option value="P0">P0 - Blocker / Critical</option>
            <option value="P1">P1 - High Priority</option>
            <option value="P2">P2 - Medium</option>
            <option value="P3">P3 - Low</option>
          </select>

          {/* Status Column Filter */}
          <select
            value={selectedColumn}
            onChange={e => setSelectedColumn(e.target.value)}
            className="text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="all">Svi Statusi (All Columns)</option>
            {columns.map(c => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Owner Filter */}
          <select
            value={selectedOwner}
            onChange={e => setSelectedOwner(e.target.value)}
            className="text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="all">Svi Članovi / Owneri</option>
            {uniqueMembers.map((m, idx) => (
              <option key={m.id ? `${m.id}_${idx}` : idx} value={m.id}>
                {m.name} ({m.role})
              </option>
            ))}
          </select>

          {/* Quick Toggle Chips */}
          <button
            type="button"
            onClick={() => setP0Only(!p0Only)}
            className={`text-xs font-bold px-2.5 py-1 rounded-xl border transition-all cursor-pointer ${
              p0Only
                ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/30'
            }`}
          >
            🔥 Samo P0
          </button>

          <button
            type="button"
            onClick={() => setBlockedOnly(!blockedOnly)}
            className={`text-xs font-bold px-2.5 py-1 rounded-xl border transition-all cursor-pointer ${
              blockedOnly
                ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-amber-50 dark:hover:bg-amber-950/30'
            }`}
          >
            🚫 Samo Blocked
          </button>

          {/* Reset Filters button */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 border border-rose-200 dark:border-rose-800 rounded-xl px-2.5 py-1 transition-all cursor-pointer flex items-center gap-1"
            >
              <X size={12} />
              Resetuj filtere ({filteredCards.length}/{cards.length})
            </button>
          )}

          <div className="ml-auto text-[11px] font-mono text-slate-400 dark:text-slate-500">
            Prikazano: <strong className="text-slate-700 dark:text-slate-200">{filteredCards.length}</strong> od {cards.length} zadataka
          </div>
        </div>
      </div>

      {/* 3. MAIN TABLE CONTAINER */}
      <div className="flex-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden flex flex-col">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            {/* Table Header with Clickable Sorting */}
            <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-800/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-700 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 font-mono">
              <tr>
                <th
                  onClick={() => handleSortClick('id')}
                  className="py-3 px-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors w-28 shrink-0"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Task ID</span>
                    {sortField === 'id' ? (
                      sortDirection === 'asc' ? <ArrowUp size={12} className="text-indigo-600" /> : <ArrowDown size={12} className="text-indigo-600" />
                    ) : (
                      <ArrowUpDown size={11} className="text-slate-300 dark:text-slate-600" />
                    )}
                  </div>
                </th>

                <th
                  onClick={() => handleSortClick('title')}
                  className="py-3 px-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors min-w-[280px]"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Task & Initiative</span>
                    {sortField === 'title' ? (
                      sortDirection === 'asc' ? <ArrowUp size={12} className="text-indigo-600" /> : <ArrowDown size={12} className="text-indigo-600" />
                    ) : (
                      <ArrowUpDown size={11} className="text-slate-300 dark:text-slate-600" />
                    )}
                  </div>
                </th>

                <th
                  onClick={() => handleSortClick('sprint')}
                  className="py-3 px-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors w-28"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Sprint</span>
                    {sortField === 'sprint' ? (
                      sortDirection === 'asc' ? <ArrowUp size={12} className="text-indigo-600" /> : <ArrowDown size={12} className="text-indigo-600" />
                    ) : (
                      <ArrowUpDown size={11} className="text-slate-300 dark:text-slate-600" />
                    )}
                  </div>
                </th>

                <th
                  onClick={() => handleSortClick('epic')}
                  className="py-3 px-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors w-28"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Epic</span>
                    {sortField === 'epic' ? (
                      sortDirection === 'asc' ? <ArrowUp size={12} className="text-indigo-600" /> : <ArrowDown size={12} className="text-indigo-600" />
                    ) : (
                      <ArrowUpDown size={11} className="text-slate-300 dark:text-slate-600" />
                    )}
                  </div>
                </th>

                <th
                  onClick={() => handleSortClick('priority')}
                  className="py-3 px-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors w-24"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Priority</span>
                    {sortField === 'priority' ? (
                      sortDirection === 'asc' ? <ArrowUp size={12} className="text-indigo-600" /> : <ArrowDown size={12} className="text-indigo-600" />
                    ) : (
                      <ArrowUpDown size={11} className="text-slate-300 dark:text-slate-600" />
                    )}
                  </div>
                </th>

                <th
                  onClick={() => handleSortClick('status')}
                  className="py-3 px-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors w-40"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Status / Column</span>
                    {sortField === 'status' ? (
                      sortDirection === 'asc' ? <ArrowUp size={12} className="text-indigo-600" /> : <ArrowDown size={12} className="text-indigo-600" />
                    ) : (
                      <ArrowUpDown size={11} className="text-slate-300 dark:text-slate-600" />
                    )}
                  </div>
                </th>

                <th
                  onClick={() => handleSortClick('owner')}
                  className="py-3 px-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors w-36"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Owner / RACI</span>
                    {sortField === 'owner' ? (
                      sortDirection === 'asc' ? <ArrowUp size={12} className="text-indigo-600" /> : <ArrowDown size={12} className="text-indigo-600" />
                    ) : (
                      <ArrowUpDown size={11} className="text-slate-300 dark:text-slate-600" />
                    )}
                  </div>
                </th>

                <th className="py-3 px-3 min-w-[180px]">
                  <span>Definition of Done (DoD)</span>
                </th>

                <th
                  onClick={() => handleSortClick('dueDate')}
                  className="py-3 px-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/50 transition-colors w-28"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Due Date</span>
                    {sortField === 'dueDate' ? (
                      sortDirection === 'asc' ? <ArrowUp size={12} className="text-indigo-600" /> : <ArrowDown size={12} className="text-indigo-600" />
                    ) : (
                      <ArrowUpDown size={11} className="text-slate-300 dark:text-slate-600" />
                    )}
                  </div>
                </th>

                <th className="py-3 px-3 text-right w-20">
                  <span>Akcije</span>
                </th>
              </tr>
            </thead>

            {/* Table Body with Grouping */}
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {groupedCards.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-slate-400">
                    <Search size={32} className="mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-semibold">Nema zadataka koji odgovaraju odabranim filterima.</p>
                    <button
                      onClick={resetFilters}
                      className="mt-3 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Poništi filtere
                    </button>
                  </td>
                </tr>
              ) : (
                groupedCards.map(group => {
                  const isCollapsed = collapsedGroups[group.id];
                  const groupCardCount = group.cards.length;
                  const groupDoneCount = group.cards.filter(c => extractCardMeta(c).isDone).length;
                  const groupSP = group.cards.reduce((sum, c) => sum + (c.storyPoints || 0), 0);

                  return (
                    <React.Fragment key={group.id}>
                      {/* Group Header Row */}
                      {groupBy !== 'none' && (
                        <tr
                          onClick={() => toggleGroupCollapse(group.id)}
                          className="bg-slate-100/70 dark:bg-slate-800/80 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 cursor-pointer select-none transition-colors"
                        >
                          <td colSpan={10} className="py-2.5 px-4 font-bold text-slate-800 dark:text-slate-100">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                {isCollapsed ? (
                                  <ChevronRight size={15} className="text-slate-400" />
                                ) : (
                                  <ChevronDown size={15} className="text-indigo-600 dark:text-indigo-400" />
                                )}
                                <span className="text-xs font-extrabold font-display">{group.title}</span>
                                <span className="text-[10px] font-mono font-bold bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded-full">
                                  {groupCardCount} {groupCardCount === 1 ? 'zadatak' : 'zadataka'}
                                </span>
                              </div>

                              <div className="flex items-center gap-3 text-[11px] font-mono">
                                <span className="text-slate-500 dark:text-slate-400">
                                  Progres: <strong className="text-emerald-600 dark:text-emerald-400">{groupDoneCount}/{groupCardCount}</strong> ({groupCardCount > 0 ? Math.round((groupDoneCount / groupCardCount) * 100) : 0}%)
                                </span>
                                <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                                  {groupSP} SP
                                </span>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}

                      {/* Group Cards Rows */}
                      {!isCollapsed &&
                        group.cards.map(card => {
                          const meta = extractCardMeta(card);

                          return (
                            <tr
                              key={card.id}
                              className="hover:bg-indigo-50/40 dark:hover:bg-slate-800/50 transition-colors group"
                            >
                              {/* 1. Task ID */}
                              <td className="py-2.5 px-4 font-mono font-bold text-[11px] text-slate-700 dark:text-slate-300">
                                <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-indigo-700 dark:text-indigo-300 font-bold inline-block">
                                  {meta.taskId || 'TASK'}
                                </span>
                              </td>

                              {/* 2. Task Title & Initiative */}
                              <td className="py-2.5 px-4 font-medium text-slate-800 dark:text-slate-100">
                                <div className="flex flex-col">
                                  <button
                                    type="button"
                                    onClick={() => onOpenCardDetails(card)}
                                    className="text-left font-semibold text-slate-800 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline transition-all cursor-pointer flex items-center gap-1.5 group-hover:translate-x-0.5"
                                  >
                                    <span>{meta.cleanTitle}</span>
                                  </button>
                                  {meta.initiative && (
                                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                                      {meta.initiative}
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* 3. Sprint */}
                              <td className="py-2.5 px-3 font-mono text-[11px]">
                                <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800/60 rounded-md font-bold inline-block">
                                  {meta.sprint}
                                </span>
                              </td>

                              {/* 4. Epic */}
                              <td className="py-2.5 px-3 font-mono text-[11px]">
                                <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-md font-bold inline-block">
                                  {meta.epic}
                                </span>
                              </td>

                              {/* 5. Priority */}
                              <td className="py-2.5 px-3 font-mono font-bold text-[11px]">
                                <span
                                  className={`px-2 py-0.5 rounded-md border inline-block ${
                                    meta.priority === 'P0'
                                      ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                                      : meta.priority === 'P1'
                                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  {meta.priority}
                                </span>
                              </td>

                              {/* 6. Status / Column Dropdown */}
                              <td className="py-2.5 px-3">
                                <select
                                  value={card.columnId}
                                  onChange={async e => {
                                    const newColId = e.target.value;
                                    await onMoveCard(card.id, newColId, 0);
                                  }}
                                  className={`text-[11px] font-bold px-2 py-1 rounded-lg border focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer w-full ${
                                    meta.isBlocked
                                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                      : meta.isDone
                                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  {columns.map(c => (
                                    <option key={c.id} value={c.id}>
                                      {c.name}
                                    </option>
                                  ))}
                                </select>
                              </td>

                              {/* 7. Owner / RACI */}
                              <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                                {meta.responsible ? (
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className={`w-5 h-5 rounded-full ${meta.responsible.color || 'bg-indigo-600'} text-[9px] font-extrabold text-white flex items-center justify-center shrink-0`}
                                    >
                                      {meta.responsible.initials || meta.responsible.name.substring(0, 2).toUpperCase()}
                                    </span>
                                    <span className="text-[11px] font-medium truncate max-w-[100px]" title={meta.responsible.name}>
                                      {meta.responsible.name.split(' ')[0]}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-slate-400 text-[11px] italic">Founder</span>
                                )}
                              </td>

                              {/* 8. Definition of Done & Subtasks */}
                              <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                                <div className="flex flex-col gap-0.5">
                                  {meta.dod ? (
                                    <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 line-clamp-1" title={meta.dod}>
                                      🎯 {meta.dod}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400 text-[10px] italic">Nije definisano</span>
                                  )}
                                  {meta.note && (
                                    <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium line-clamp-1" title={meta.note}>
                                      ⚠️ {meta.note}
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* 9. Due Date */}
                              <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                                {card.dueDate ? (
                                  <span className="flex items-center gap-1">
                                    <Calendar size={11} className="text-slate-400" />
                                    {card.dueDate}
                                  </span>
                                ) : (
                                  <span className="text-slate-400 italic">-</span>
                                )}
                              </td>

                              {/* 10. Actions */}
                              <td className="py-2.5 px-3 text-right">
                                <div className="flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                                  <button
                                    type="button"
                                    onClick={() => onOpenCardDetails(card)}
                                    className="p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                                    title="Otvori detalje zadatka"
                                  >
                                    <Eye size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (window.confirm(`Da li ste sigurni da želite da obrišete zadatak "${meta.cleanTitle}"?`)) {
                                        onDeleteCard(card.id);
                                      }
                                    }}
                                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer"
                                    title="Obriši zadatak"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
