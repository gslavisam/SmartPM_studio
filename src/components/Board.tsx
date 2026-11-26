import { useState, useEffect, useMemo, FormEvent } from 'react';
import { Project as ProjectType, Board as BoardType, Column as ColumnType, Card as CardType, Subtask, AIReport, TeamMember } from '../types.js';
import Column from './Column.tsx';
import CardModal from './CardModal.tsx';
import BoardSummaryModal from './BoardSummaryModal.tsx';
import ConfirmationModal from './ConfirmationModal.tsx';
import NotificationPanel from './NotificationPanel.tsx';
import SmartPMCopilot from './SmartPMCopilot.tsx';
import SpecDevModal from './SpecDevModal.tsx';
import { HelpModal } from './HelpModal.tsx';
import { ProgramOverview } from './ProgramOverview.tsx';
import { PmoAiToolkitModal } from './PmoAiToolkitModal.tsx';
import { TableView } from './TableView.tsx';
import { Sparkles, Plus, Layers, AlertCircle, RefreshCw, FolderPlus, Trash2, X, LayoutGrid, Trello, TrendingUp, Users, CheckCircle2, Calendar, Clock, Activity, Briefcase, Database, Milestone, ArrowRight, Sliders, Check, Sun, Moon, Bell, Bot, FileCode2, ChevronDown, MoreVertical, Wrench, ChevronLeft, ChevronRight, PanelRightClose, PanelRightOpen, BarChart3, PieChart, UserCheck, Webhook, GitPullRequest, Zap, Code2, CheckSquare, HelpCircle, Building2, LogOut, List } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const SUBTASKS_BACKUP_KEY = 'smartpm_subtasks_backup_v1';

function getLocalSubtasksBackup(): Subtask[] {
  try {
    const raw = localStorage.getItem(SUBTASKS_BACKUP_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveLocalSubtasksBackup(subtasks: Subtask[]) {
  try {
    if (Array.isArray(subtasks) && subtasks.length > 0) {
      const existing = getLocalSubtasksBackup();
      const map = new Map<string, Subtask>();
      existing.forEach(s => { if (s && s.id) map.set(s.id, s); });
      subtasks.forEach(s => { if (s && s.id) map.set(s.id, s); });
      localStorage.setItem(SUBTASKS_BACKUP_KEY, JSON.stringify(Array.from(map.values())));
    }
  } catch (e) {
    console.error('Failed to backup subtasks to localStorage', e);
  }
}

export default function Board() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('isLoggedIn') === 'true';
  });
  const [loginUsername, setLoginUsername] = useState('Slaviša G.');
  const [loginPassword, setLoginPassword] = useState('admin');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [projects, setProjects] = useState<ProjectType[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => {
    return localStorage.getItem('smartpm_selected_project_id') || '';
  });
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');

  const [boards, setBoards] = useState<BoardType[]>([]);
  const [selectedBoardId, setSelectedBoardId] = useState<string>(() => {
    return localStorage.getItem('smartpm_selected_board_id') || '';
  });
  
  const [columns, setColumns] = useState<ColumnType[]>([]);
  const [cards, setCards] = useState<CardType[]>([]);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);

  const [activeCard, setActiveCard] = useState<CardType | null>(null);

  // Dark/Light Mode Theme State
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [isSpecDevOpen, setIsSpecDevOpen] = useState(false);
  const [isPmoAiOpen, setIsPmoAiOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isQuickAddMenuOpen, setIsQuickAddMenuOpen] = useState(false);
  const [isToolsMenuOpen, setIsToolsMenuOpen] = useState(false);
  const [isRightPanelCollapsed, setIsRightPanelCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('theme');
    return saved === 'dark';
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Notifications State & Logic
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchUnreadCount = async (boardId?: string) => {
    const activeId = boardId || selectedBoardId;
    if (!activeId) return;
    try {
      const res = await fetch(`/api/notifications?boardId=${activeId}`);
      if (res.ok) {
        const data = await res.json();
        setUnreadCount(data.length);
      }
    } catch (e) {
      console.error('Error fetching unread notification count:', e);
    }
  };

  useEffect(() => {
    if (selectedBoardId) {
      fetchUnreadCount(selectedBoardId);
    }
  }, [selectedBoardId, isNotificationsOpen]);

  // Active view tab (Program, Roadmap/Project, Bento Dashboard, Kanban or Table)
  const [activeTab, setActiveTab] = useState<'program' | 'roadmap' | 'dashboard' | 'kanban' | 'table'>(() => {
    const saved = localStorage.getItem('smartpm_active_tab');
    if (saved && ['program', 'roadmap', 'dashboard', 'kanban', 'table'].includes(saved)) {
      return saved as any;
    }
    return 'program';
  });

  useEffect(() => {
    if (activeTab) {
      localStorage.setItem('smartpm_active_tab', activeTab);
    }
  }, [activeTab]);

  const [allCardsList, setAllCardsList] = useState<CardType[]>([]);
  const [allColumnsList, setAllColumnsList] = useState<ColumnType[]>([]);

  const fetchAllCardsAndColumns = async () => {
    try {
      const [cRes, colRes] = await Promise.all([
        fetch('/api/all-cards'),
        fetch('/api/all-columns')
      ]);
      if (cRes.ok) {
        const cData = await cRes.json();
        setAllCardsList(cData);
      }
      if (colRes.ok) {
        const colData = await colRes.json();
        setAllColumnsList(colData);
      }
    } catch (err) {
      console.error('Error fetching all cards/columns:', err);
    }
  };

  // Selected Phase in Roadmap view
  const [selectedPhase, setSelectedPhase] = useState<number>(() => {
    const saved = localStorage.getItem('smartpm_selected_phase');
    const parsed = saved ? parseInt(saved, 10) : 1;
    return isNaN(parsed) ? 1 : parsed;
  });

  useEffect(() => {
    localStorage.setItem('smartpm_selected_phase', String(selectedPhase));
  }, [selectedPhase]);

  // Board Report state
  const [boardReport, setBoardReport] = useState<AIReport | null>(null);
  const [isReportLoading, setIsReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // Strategic editing states
  const [isEditingStrategic, setIsEditingStrategic] = useState(false);
  const [editSponsor, setEditSponsor] = useState('');
  const [editBudget, setEditBudget] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPhases, setEditPhases] = useState<any[]>([]);
  const [newMilestoneTexts, setNewMilestoneTexts] = useState<{[key: number]: string}>({});

  // Team members editing states
  const [isEditingMembers, setIsEditingMembers] = useState(false);
  const [editMembers, setEditMembers] = useState<any[]>([]);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('');

  const handleLogout = async () => {
    if (window.confirm("Da li ste sigurni da želite da se odjavite? Vaši uneti zadaci, subtaskovi i izmene ostaju bezbedno sačuvani.")) {
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('smartpm_selected_project_id');
      localStorage.removeItem('smartpm_selected_board_id');
      localStorage.removeItem('smartpm_active_tab');
      localStorage.removeItem('smartpm_selected_phase');
      setIsLoggedIn(false);
      setProjects([]);
      setBoards([]);
      setColumns([]);
      setCards([]);
      setSubtasks([]);
      setSelectedProjectId('');
      setSelectedBoardId('');
    }
  };

  const handleLogin = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setIsLoggingIn(true);
    setLoginError('');
    try {
      localStorage.setItem('isLoggedIn', 'true');
      setIsLoggedIn(true);
      await fetchInitialData();
      await fetchAllCardsAndColumns();
    } catch (err) {
      console.error("Login error:", err);
      setLoginError("Greška pri učitavanju radnog prostora. Molimo pokušajte ponovo.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  // P1 Team Member & P2 Strategic Filters State & Enterprise Epic/Sprint Filters
  const [selectedMemberFilters, setSelectedMemberFilters] = useState<string[]>([]);
  const [isMemberDropdownOpen, setIsMemberDropdownOpen] = useState(false);
  const [selectedPhaseFilter, setSelectedPhaseFilter] = useState<string>('all');
  const [selectedStreamFilter, setSelectedStreamFilter] = useState<string>('all');
  const [selectedEpicFilter, setSelectedEpicFilter] = useState<string>('all');
  const [selectedSprintFilter, setSelectedSprintFilter] = useState<string>('all');
  const [isWorkloadModalOpen, setIsWorkloadModalOpen] = useState(false);
  const [matrixCellModalData, setMatrixCellModalData] = useState<{
    phaseId?: string;
    phaseName: string;
    streamId?: string;
    streamName: string;
    matchedCards: CardType[];
  } | null>(null);

  // P3 Integrations & Webhook Hub State
  const [isIntegrationsModalOpen, setIsIntegrationsModalOpen] = useState(false);
  const [integrationsTab, setIntegrationsTab] = useState<'webhooks' | 'spec_sync' | 'rules'>('webhooks');
  const [webhookCardId, setWebhookCardId] = useState<string>('');
  const [webhookEventType, setWebhookEventType] = useState<'push' | 'pull_request.closed' | 'ci_build.success'>('pull_request.closed');
  const [webhookAuthor, setWebhookAuthor] = useState('Slavisa (DevOps Lead)');
  const [webhookBranch, setWebhookBranch] = useState('feature/p3-integrations');
  const [webhookCommitMessage, setWebhookCommitMessage] = useState('fix(p3): integrate automated webhooks and SpecDev sync');
  const [isWebhookTriggering, setIsWebhookTriggering] = useState(false);
  const [webhookLogs, setWebhookLogs] = useState<{ id: string; time: string; msg: string; type: 'success' | 'info' | 'error' }[]>([]);
  const [automationRules, setAutomationRules] = useState({
    autoDoneOnSubtasks: true,
    syncSpecStatus: true,
    notifyRaciOnMove: true,
    ciBlockOnFail: false
  });

  // Bulk Import state
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importUseAi, setImportUseAi] = useState(true);
  const [importTargetColumnId, setImportTargetColumnId] = useState('');
  const [isImportLoading, setIsImportLoading] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  // New Board Creator states
  const [isCreatingBoard, setIsCreatingBoard] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [newBoardTemplate, setNewBoardTemplate] = useState<'kanban' | 'backlog' | 'bugs' | 'raci'>('kanban');

  // New Column Creator states
  const [isCreatingCol, setIsCreatingCol] = useState(false);
  const [newColName, setNewColName] = useState('');

  // Global loading
  const [loading, setLoading] = useState(true);

  // Global Confirmation Modal State
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    isDestructive?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const triggerConfirmation = (config: {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    isDestructive?: boolean;
    onConfirm: () => void;
  }) => {
    setConfirmState({
      isOpen: true,
      title: config.title,
      message: config.message,
      confirmText: config.confirmText,
      cancelText: config.cancelText,
      isDestructive: config.isDestructive,
      onConfirm: () => {
        config.onConfirm();
        setConfirmState(null);
      }
    });
  };

  // Sync default target column for import when columns load
  useEffect(() => {
    if (columns.length > 0) {
      setImportTargetColumnId(columns[0].id);
    } else {
      setImportTargetColumnId('');
    }
  }, [columns]);

  // Fetch initial projects and boards
  useEffect(() => {
    if (isLoggedIn) {
      fetchInitialData();
    }
  }, [isLoggedIn]);

  // Fetch columns, cards, subtasks whenever boardId changes (runs silently without blocking UI)
  useEffect(() => {
    if (isLoggedIn && selectedBoardId) {
      fetchBoardDetails(selectedBoardId, false);
    }
  }, [selectedBoardId, isLoggedIn]);

  const fetchInitialData = async () => {
    try {
      const res = await fetch('/api/workspace-data');
      if (res.ok) {
        const data = await res.json();
        const projData: ProjectType[] = data.projects || [];
        const boardData: BoardType[] = data.boards || [];
        const allCols: ColumnType[] = data.columns || [];
        const allCrds: CardType[] = data.cards || [];
        let allSubs: Subtask[] = data.subtasks || [];

        setProjects(projData);
        setBoards(boardData);
        setAllColumnsList(allCols);
        setAllCardsList(allCrds);

        // Check client-side backup for any user subtasks missing from server (e.g. after container restart / cold start)
        const localBackup = getLocalSubtasksBackup();
        const missingOnServer = localBackup.filter(
          localSub => !allSubs.some(srvSub => srvSub.id === localSub.id)
        );

        if (missingOnServer.length > 0) {
          try {
            const syncRes = await fetch('/api/subtasks/sync-batch', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ subtasks: localBackup })
            });
            if (syncRes.ok) {
              const syncData = await syncRes.json();
              if (syncData.subtasks) {
                allSubs = syncData.subtasks;
              }
            }
          } catch (syncErr) {
            console.warn('Batch subtask sync warning:', syncErr);
          }
        }

        saveLocalSubtasksBackup(allSubs);
        setSubtasks(allSubs);

        // Initial project & board selection computed in-memory instantly based on saved session or default
        if (projData.length > 0) {
          const savedProjId = localStorage.getItem('smartpm_selected_project_id');
          const savedBoardId = localStorage.getItem('smartpm_selected_board_id');

          let activeProj = projData.find(p => p.id === savedProjId);
          if (!activeProj) {
            activeProj = projData.find(p => p.id === 'p1') || projData[0];
          }

          setSelectedProjectId(activeProj.id);
          localStorage.setItem('smartpm_selected_project_id', activeProj.id);

          const projectBoards = boardData.filter(b => b.projectId === activeProj.id);
          let activeBoard = projectBoards.find(b => b.id === savedBoardId);
          if (!activeBoard && projectBoards.length > 0) {
            activeBoard = projectBoards.find(b => b.id === 'b3') || projectBoards[0];
          } else if (!activeBoard && boardData.length > 0) {
            activeBoard = boardData[0];
          }

          if (activeBoard) {
            setSelectedBoardId(activeBoard.id);
            localStorage.setItem('smartpm_selected_board_id', activeBoard.id);

            const initCols = allCols
              .filter(c => c.boardId === activeBoard.id)
              .sort((a, b) => a.position - b.position);
            const initColIds = initCols.map(c => c.id);
            const initCards = allCrds
              .filter(c => initColIds.includes(c.columnId))
              .sort((a, b) => a.position - b.position);

            setColumns(initCols);
            setCards(initCards);
            fetchUnreadCount(activeBoard.id);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching workspace data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectBoard = (boardId: string) => {
    // Instant optimistic transition from in-memory cache
    if (allColumnsList.length > 0) {
      const targetCols = allColumnsList
        .filter(c => c.boardId === boardId)
        .sort((a, b) => a.position - b.position);
      const targetColIds = targetCols.map(c => c.id);
      const targetCards = allCardsList
        .filter(c => targetColIds.includes(c.columnId))
        .sort((a, b) => a.position - b.position);

      if (targetCols.length > 0) {
        setColumns(targetCols);
        setCards(targetCards);
      }
    }
    setSelectedBoardId(boardId);
    if (boardId) {
      localStorage.setItem('smartpm_selected_board_id', boardId);
    }
  };

  const handleSelectProject = (projId: string) => {
    setSelectedProjectId(projId);
    if (projId) {
      localStorage.setItem('smartpm_selected_project_id', projId);
    }
    const projBoards = boards.filter(b => b.projectId === projId);
    if (projBoards.length > 0) {
      const targetBoard = projBoards[0];
      handleSelectBoard(targetBoard.id);
    } else {
      setSelectedBoardId('');
      setColumns([]);
      setCards([]);
    }
  };

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newProjectName.trim() })
      });
      if (res.ok) {
        const data = await res.json();
        setProjects([...projects, data.project]);
        if (data.defaultBoard) {
          setBoards([...boards, data.defaultBoard]);
          setSelectedBoardId(data.defaultBoard.id);
        }
        setSelectedProjectId(data.project.id);
        setNewProjectName('');
        setIsCreatingProject(false);
      }
    } catch (err) {
      console.error('Error creating project:', err);
    }
  };

  const fetchBoardDetails = async (boardId: string, showLoadingSpinner = false) => {
    if (showLoadingSpinner && columns.length === 0) {
      setLoading(true);
    }
    try {
      const res = await fetch(`/api/boards/${boardId}/full`);
      if (res.ok) {
        const data = await res.json();
        const cols: ColumnType[] = data.columns || [];
        const crds: CardType[] = data.cards || [];
        const subs: Subtask[] = data.subtasks || [];

        setColumns(cols);
        setCards(crds);

        // Keep in-memory master caches updated
        setAllColumnsList(prev => {
          const others = prev.filter(c => c.boardId !== boardId);
          return [...others, ...cols];
        });
        setAllCardsList(prev => {
          const colIds = cols.map(c => c.id);
          const others = prev.filter(c => !colIds.includes(c.columnId));
          return [...others, ...crds];
        });

        if (subs.length > 0) {
          setSubtasks(prev => {
            const map = new Map<string, Subtask>();
            prev.forEach(s => map.set(s.id, s));
            subs.forEach(s => map.set(s.id, s));
            return Array.from(map.values());
          });
          saveLocalSubtasksBackup(subs);
        }
      }
      fetchUnreadCount(boardId);
    } catch (err) {
      console.error('Error fetching board details:', err);
    } finally {
      if (showLoadingSpinner) {
        setLoading(false);
      }
    }
  };

  // CREATE NEW BOARD IN SELECTED PROJECT
  const handleCreateBoard = async (e: FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    try {
      const res = await fetch('/api/boards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newBoardName.trim(),
          template: newBoardTemplate,
          projectId: selectedProjectId || 'p1'
        })
      });
      if (res.ok) {
        const created: BoardType = await res.json();
        setBoards([...boards, created]);
        setSelectedBoardId(created.id);
        setNewBoardName('');
        setNewBoardTemplate('kanban');
        setIsCreatingBoard(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // DELETE BOARD
  const handleDeleteBoard = async () => {
    if (!selectedBoardId) return;
    const activeBoard = boards.find(b => b.id === selectedBoardId);
    
    triggerConfirmation({
      title: 'Delete board',
      message: `Are you sure you want to permanently delete board "${activeBoard?.name || ''}" and all its tasks? This action cannot be undone.`,
      confirmText: 'Delete board',
      isDestructive: true,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/boards/${selectedBoardId}`, { method: 'DELETE' });
          if (res.ok) {
            const remainingBoards = boards.filter(b => b.id !== selectedBoardId);
            setBoards(remainingBoards);
            if (remainingBoards.length > 0) {
              setSelectedBoardId(remainingBoards[0].id);
            } else {
              setSelectedBoardId('');
              setColumns([]);
              setCards([]);
              setSubtasks([]);
            }
          }
        } catch (err) {
          console.error(err);
        }
      }
    });
  };

  // CREATE NEW COLUMN
  const handleCreateColumn = async (e: FormEvent) => {
    e.preventDefault();
    if (!newColName.trim() || !selectedBoardId) return;
    try {
      const res = await fetch('/api/columns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ boardId: selectedBoardId, name: newColName.trim() })
      });
      if (res.ok) {
        const created: ColumnType = await res.json();
        setColumns([...columns, created]);
        setNewColName('');
        setIsCreatingCol(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // RENAME COLUMN
  const handleRenameColumn = async (columnId: string, name: string) => {
    try {
      const res = await fetch(`/api/columns/${columnId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      if (res.ok) {
        const updated = await res.json();
        setColumns(columns.map(c => c.id === columnId ? updated : c));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // DELETE COLUMN
  const handleDeleteColumn = async (columnId: string) => {
    const col = columns.find(c => c.id === columnId);
    triggerConfirmation({
      title: 'Delete column',
      message: `Are you sure you want to permanently delete column "${col?.name || ''}" and all its cards? This action cannot be undone.`,
      confirmText: 'Delete column',
      isDestructive: true,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/columns/${columnId}`, { method: 'DELETE' });
          if (res.ok) {
            setColumns(columns.filter(c => c.id !== columnId));
            setCards(cards.filter(c => c.columnId !== columnId));
          }
        } catch (err) {
          console.error(err);
        }
      }
    });
  };

  // ADD NEW CARD
  const handleAddCard = async (columnId: string, title: string) => {
    try {
      const res = await fetch('/api/cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ columnId, title })
      });
      if (res.ok) {
        const created: CardType = await res.json();
        setCards([...cards, created]);
        setAllCardsList(prev => [...prev, created]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // MOVE CARD (DRAG AND DROP HANDLER)
  const handleMoveCard = async (cardId: string, destColumnId: string) => {
    // Find the card being moved
    const movedCard = cards.find(c => c.id === cardId);
    if (!movedCard) return;

    // Optimistic UI updates
    const oldColumnId = movedCard.columnId;
    movedCard.columnId = destColumnId;

    // Filter cards from target column and old column to reorganize positions
    const otherCards = cards.filter(c => c.id !== cardId);
    
    // Sort and map positions
    const targetCards = [...otherCards.filter(c => c.columnId === destColumnId), movedCard]
      .map((c, idx) => ({ ...c, position: idx }));
    
    const sourceCards = otherCards.filter(c => c.columnId === oldColumnId)
      .map((c, idx) => ({ ...c, position: idx }));

    const updatedAllCards = [
      ...otherCards.filter(c => c.columnId !== oldColumnId && c.columnId !== destColumnId),
      ...sourceCards,
      ...targetCards
    ];

    setCards(updatedAllCards);
    setAllCardsList(prev => {
      const updatedMap = new Map(updatedAllCards.map(c => [c.id, c]));
      return prev.map(c => updatedMap.get(c.id) || c);
    });

    try {
      // API call to persist the database change
      await fetch(`/api/cards/${cardId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ columnId: destColumnId })
      });

      // API call to reorder positions for bulk perzistence
      const reorderPayload = updatedAllCards.map(c => ({ id: c.id, columnId: c.columnId, position: c.position }));
      await fetch('/api/cards/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reorderedCards: reorderPayload })
      });
    } catch (err) {
      console.error('Error persisting card movement:', err);
      // Re-fetch everything on error to revert safely
      fetchBoardDetails(selectedBoardId, false);
    }
  };

  // UPDATE CARD PROPERTIES FROM MODAL
  const handleUpdateCard = async (cardId: string, updates: Partial<CardType>) => {
    try {
      const res = await fetch(`/api/cards/${cardId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        const updated = await res.json();
        setCards(cards.map(c => c.id === cardId ? updated : c));
        setAllCardsList(prev => prev.map(c => c.id === cardId ? updated : c));
        if (activeCard && activeCard.id === cardId) {
          setActiveCard(updated);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // MOVE CARD TO ANOTHER BOARD IN PROJECT
  const handleMoveCardToBoard = async (cardId: string, targetBoardId: string, targetColumnId: string) => {
    try {
      const res = await fetch(`/api/cards/${cardId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ columnId: targetColumnId })
      });

      if (res.ok) {
        const targetBoard = boards.find(b => b.id === targetBoardId);
        const cardMoved = cards.find(c => c.id === cardId);

        // Remove card from current board view
        setCards(cards.filter(c => c.id !== cardId));
        setAllCardsList(prev => prev.map(c => c.id === cardId ? { ...c, columnId: targetColumnId } : c));
        setActiveCard(null);

        if (selectedBoardId) {
          const tBoardName = targetBoard?.name || 'another board';
          const cTitle = cardMoved?.title || 'Task';
          fetchUnreadCount(selectedBoardId);
          setReportError(null);
        }
      }
    } catch (err) {
      console.error('Error moving card to another board:', err);
    }
  };

  // DELETE CARD FROM MODAL
  const handleDeleteCard = async (cardId: string) => {
    try {
      const res = await fetch(`/api/cards/${cardId}`, { method: 'DELETE' });
      if (res.ok) {
        setCards(cards.filter(c => c.id !== cardId));
        setAllCardsList(prev => prev.filter(c => c.id !== cardId));
        setSubtasks(subtasks.filter(s => s.cardId !== cardId));
        setActiveCard(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // GENERATE SMART BOARD SUMMARY (AI REPORT)
  const handleGenerateSummary = async () => {
    setIsReportLoading(true);
    setReportError(null);
    setBoardReport(null);
    try {
      const currentBoard = boards.find(b => b.id === selectedBoardId);
      const res = await fetch('/api/ai/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boardName: currentBoard?.name,
          columns,
          cards,
          subtasks
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to generate report.');
      }

      const report: AIReport = await res.json();
      setBoardReport(report);
    } catch (err: any) {
      console.error(err);
      setReportError(err.message || 'Error while generating board analysis with AI assistant.');
    } finally {
      setIsReportLoading(false);
    }
  };

  const detectedJsonInfo = useMemo(() => {
    const trimmed = importText.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return null;
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return {
          count: parsed.length,
          label: `${parsed.length} items (Array format)`
        };
      }
      if (parsed && typeof parsed === 'object') {
        const candidates = parsed.requirements || parsed.tasks || parsed.cards || parsed.items || parsed.issues;
        if (Array.isArray(candidates)) {
          const name = parsed.metadata?.project || parsed.metadata?.workstream || (parsed.requirements ? 'RTM Requirements' : 'Task List');
          return {
            count: candidates.length,
            label: `${candidates.length} items (${name})`
          };
        }
      }
      return null;
    } catch {
      return null;
    }
  }, [importText]);

  const handleBulkImport = async (e: FormEvent) => {
    e.preventDefault();
    if (!importText.trim() || !importTargetColumnId) return;
    setIsImportLoading(true);
    setImportError(null);
    try {
      const res = await fetch('/api/cards/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          columnId: importTargetColumnId,
          text: importText.trim(),
          useAi: importUseAi
        })
      });

      if (!res.ok) {
        let errorMsg = 'Failed to import tasks.';
        try {
          const errData = await res.json();
          errorMsg = errData.error || errorMsg;
        } catch {
          const text = await res.text();
          errorMsg = text.slice(0, 200) || `Server error (${res.status})`;
        }
        throw new Error(errorMsg);
      }

      // Successful import! Let's refresh board details
      await fetchBoardDetails(selectedBoardId);
      
      // Clear inputs and close modal
      setImportText('');
      setIsImportModalOpen(false);
    } catch (err: any) {
      console.error('Bulk Import Error:', err);
      setImportError(err.message || 'Error during task import.');
    } finally {
      setIsImportLoading(false);
    }
  };

  // Fallback / Defaults for strategic data per board
  const getBoardStrategicData = (board: BoardType | undefined) => {
    const defaultMembers = [
      { id: 'm1', name: 'Slaviša G.', role: 'Project Manager', initials: 'SG', color: 'bg-indigo-600' },
      { id: 'm2', name: 'Milica K.', role: 'Backend Developer', initials: 'MK', color: 'bg-emerald-500' },
      { id: 'm3', name: 'Ana S.', role: 'UI/UX Designer', initials: 'AS', color: 'bg-amber-500' },
      { id: 'm4', name: 'Marko P.', role: 'Tech Lead / Architect', initials: 'MP', color: 'bg-blue-600' },
      { id: 'm5', name: 'Jelena N.', role: 'QA Engineer', initials: 'JN', color: 'bg-rose-500' },
      { id: 'm6', name: 'Nikola I.', role: 'DevOps Engineer', initials: 'NI', color: 'bg-purple-600' }
    ];

    if (!board) {
      return {
        sponsor: 'Not defined',
        budget: 'Not defined',
        description: 'Strategic plan and project scope definition.',
        phases: [] as any[],
        members: defaultMembers
      };
    }

    const semantraPhases = [
      {
        id: 'p1',
        name: 'Phase 1: Research & Design',
        shortName: 'Research & UX',
        status: 'completed' as const,
        timeline: '01.05. - 15.06.2026',
        progress: 100,
        description: 'Initial project phase focused on user research, wireframing, system architecture setup, and technical specifications.',
        milestones: [
          { name: 'User interviews & UX research', done: true },
          { name: 'Wireframes & interactive Figma prototype', done: true },
          { name: 'Technical architecture & database schema definition', done: true }
        ],
        streamsInvolved: ['Design', 'Backend']
      },
      {
        id: 'p2',
        name: 'Phase 2: Core System Development (MVP)',
        shortName: 'Core MVP Dev',
        status: 'active' as const,
        timeline: '16.06. - 31.08.2026',
        progress: 75,
        description: 'Active development phase of core features. Express REST API backend, local data storage, interactive Kanban interface with smart management and AI analytics.',
        milestones: [
          { name: 'Vite & Tailwind CSS environment setup', done: true },
          { name: 'SQLite + REST API Express router development', done: true },
          { name: 'Kanban board with Drag & Drop card movement', done: false },
          { name: 'Gemini API integration for analytics & subtasks', done: false }
        ],
        streamsInvolved: ['Frontend', 'Backend', 'Design']
      },
      {
        id: 'p3',
        name: 'Phase 3: Integrations & AI Modules',
        shortName: 'Integrations & AI',
        status: 'planned' as const,
        timeline: '01.09. - 15.10.2026',
        progress: 15,
        description: 'Planned external systems integration, Google OAuth authentication, and AI PM reports with automated burn rate prediction.',
        milestones: [
          { name: 'Google OAuth user authentication', done: false },
          { name: 'External repository and import system integration', done: false },
          { name: 'Automated weekly AI PM reports', done: false }
        ],
        streamsInvolved: ['Backend', 'DevOps']
      },
      {
        id: 'p4',
        name: 'Phase 4: QA, Polish & Launch',
        shortName: 'QA & Launch',
        status: 'planned' as const,
        timeline: '16.10. - 15.11.2026',
        progress: 0,
        description: 'Final performance testing, database query optimization, bug fixes, CI/CD pipeline configuration, and Cloud Run production release.',
        milestones: [
          { name: 'Comprehensive QA & security testing', done: false },
          { name: 'Database & query speed optimization', done: false },
          { name: 'CI/CD pipeline configuration & deployment', done: false }
        ],
        streamsInvolved: ['DevOps', 'Frontend']
      }
    ];

    const genericPhases = [
      {
        id: 'gp1',
        name: 'Phase 1: Planning & Analysis',
        shortName: 'Planning',
        status: 'completed' as const,
        timeline: '01.07. - 20.07.2026',
        progress: 100,
        description: 'Planning project goals, resource analysis, defining scope of work, and setting initial roadmap steps.',
        milestones: [
          { name: 'Define main goals & domain scope', done: true },
          { name: 'Team role distribution', done: true }
        ],
        streamsInvolved: ['Design', 'Backend']
      },
      {
        id: 'gp2',
        name: 'Phase 2: Implementation & Development',
        shortName: 'Execution',
        status: 'active' as const,
        timeline: '21.07. - 31.08.2026',
        progress: 30,
        description: 'Main development cycle. Working on features, integration, and connecting the database with the client UI.',
        milestones: [
          { name: 'Create basic prototype', done: true },
          { name: 'Connect DB and API routes', done: false },
          { name: 'Design user interface', done: false }
        ],
        streamsInvolved: ['Frontend', 'Backend', 'Design']
      },
      {
        id: 'gp3',
        name: 'Phase 3: Delivery & Launch',
        shortName: 'Launch',
        status: 'planned' as const,
        timeline: '01.09. - 15.09.2026',
        progress: 0,
        description: 'Final polish, code testing, bug fixing, and production release.',
        milestones: [
          { name: 'Comprehensive testing', done: false },
          { name: 'Launch & presentation', done: false }
        ],
        streamsInvolved: ['DevOps', 'Frontend']
      }
    ];

    const isSemantra = board.name.includes('Semantra') || board.id === 'b3';

    return {
      sponsor: board.sponsor || (isSemantra ? 'Semantra Board of Directors' : 'Not defined'),
      budget: board.budget || (isSemantra ? '120 MD (Man-Days)' : 'Not defined'),
      description: board.description || (isSemantra ? 'Comprehensive Semantra platform for semantic search and agile management. Project goal is integrating advanced LLMs with hybrid Kanban boards for automated subtask delegation and smart performance analytics.' : `Strategic plan and scope definition for project "${board.name}". Configure goals and phases to track high-level progress.`),
      phases: board.phases || (isSemantra ? semantraPhases : genericPhases),
      members: board.members || defaultMembers
    };
  };

  // Helper to retrieve cleanly deduplicated members list for any board
  const getBoardMembers = (board: BoardType | undefined): TeamMember[] => {
    const raw = (board?.members && board.members.length > 0)
      ? board.members
      : getBoardStrategicData(board).members;
    const map = new Map<string, TeamMember>();
    raw.forEach((m: any, idx: number) => {
      if (m) {
        const id = m.id || `m_${idx}`;
        if (!map.has(id)) {
          map.set(id, { ...m, id });
        }
      }
    });
    return Array.from(map.values());
  };

  const activeBoard = boards.find(b => b.id === selectedBoardId);
  const currentStrategicData = getBoardStrategicData(activeBoard);
  const projectPhases = currentStrategicData.phases;

  // Clamped selected phase index to avoid out of bounds errors when switching boards
  const safeSelectedPhase = selectedPhase < projectPhases.length ? selectedPhase : 0;

  // Strategic handlers
  const handleOpenEditStrategic = () => {
    setEditSponsor(currentStrategicData.sponsor);
    setEditBudget(currentStrategicData.budget);
    setEditDescription(currentStrategicData.description);
    setEditPhases(JSON.parse(JSON.stringify(currentStrategicData.phases)));
    setIsEditingStrategic(true);
  };

  const handleSaveStrategic = async () => {
    if (!selectedBoardId) return;
    try {
      const res = await fetch(`/api/boards/${selectedBoardId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sponsor: editSponsor,
          budget: editBudget,
          description: editDescription,
          phases: editPhases
        })
      });
      if (res.ok) {
        const updatedBoard = await res.json();
        setBoards(boards.map(b => b.id === selectedBoardId ? updatedBoard : b));
        setIsEditingStrategic(false);
      } else {
        alert('An error occurred while saving strategic data.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenEditMembers = () => {
    setEditMembers(JSON.parse(JSON.stringify(currentStrategicData.members || [])));
    setNewMemberName('');
    setNewMemberRole('');
    setIsEditingMembers(true);
  };

  const handleSaveMembers = async () => {
    if (!selectedBoardId) return;
    try {
      const res = await fetch(`/api/boards/${selectedBoardId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          members: editMembers
        })
      });
      if (res.ok) {
        const updatedBoard = await res.json();
        setBoards(boards.map(b => b.id === selectedBoardId ? updatedBoard : b));
        setIsEditingMembers(false);
      } else {
        alert('An error occurred while saving team members.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Dynamic Workstream metrics computer
  const getStreamMetrics = (streamName: string) => {
    const matchedCards = cards.filter(c => {
      if (c.stream === streamName) return true;
      if (streamName === 'Design' || streamName === 'Dizajn') {
        return c.tags.some(t => ['Dizajn', 'Design', 'UI', 'Figma', 'UX', 'UI/UX'].includes(t));
      } else if (streamName === 'Backend') {
        return c.tags.some(t => ['Baza', 'Database', 'Backend', 'Express', 'Auth', 'Security'].includes(t));
      } else if (streamName === 'Frontend') {
        return c.tags.some(t => ['Frontend', 'UI', 'Drag-and-Drop', 'Vite', 'React'].includes(t));
      } else if (streamName === 'DevOps') {
        return c.tags.some(t => ['DevOps', 'Cloud', 'Vite', 'Deploy', 'Setup', 'PWA'].includes(t));
      }
      return false;
    });

    const total = matchedCards.length;
    const doneCol = columns[columns.length - 1];
    const doneCards = doneCol ? matchedCards.filter(c => c.columnId === doneCol.id) : [];
    const completed = doneCards.length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    const totalSP = matchedCards.reduce((sum, c) => sum + (c.storyPoints || 0), 0);

    return { total, completed, progress, totalSP, cards: matchedCards };
  };

  // Dynamic Phase metrics computer
  const getPhaseMetrics = (phase: any, phaseIdx: number) => {
    const phaseIdKey = phase?.id || `p${phaseIdx + 1}`;
    const matchedCards = cards.filter(c => {
      if (c.phaseId === phaseIdKey || c.phaseId === `phase-${phaseIdx + 1}` || c.phaseId === `p${phaseIdx + 1}`) return true;
      const pTag = `faza ${phaseIdx + 1}`;
      const pTag2 = `phase ${phaseIdx + 1}`;
      return c.tags.some(t => t.toLowerCase().includes(pTag) || t.toLowerCase().includes(pTag2));
    });

    const total = matchedCards.length;
    const doneCol = columns[columns.length - 1];
    const doneCards = doneCol ? matchedCards.filter(c => c.columnId === doneCol.id) : [];
    const completed = doneCards.length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : (phase?.progress || 0);
    const totalSP = matchedCards.reduce((sum, c) => sum + (c.storyPoints || 0), 0);

    return { total, completed, progress, totalSP, cards: matchedCards };
  };

  // Helper to extract epic and sprint from a card
  const getCardEpic = (c: CardType) => {
    if (c.epic) return c.epic.trim().toUpperCase();
    const epicDescMatch = c.description?.match(/\*\*Epic:\*\*\s*([A-Za-z0-9_\-]+)/);
    if (epicDescMatch) return epicDescMatch[1].trim().toUpperCase();
    const knownEpics = ['GOV', 'PROD', 'TECH', 'BUS', 'FUND', 'OPS', 'SEC', 'COMM', 'LEGAL', 'CUSTOMER', 'MEASURE', 'SALES', 'FIN', 'GATE'];
    const foundEpic = c.tags?.find(t => knownEpics.includes(t.toUpperCase()));
    if (foundEpic) return foundEpic.toUpperCase();
    return 'GENERAL';
  };

  const getCardSprint = (c: CardType) => {
    if (c.sprint) return c.sprint.trim().toUpperCase();
    const sprintTag = c.tags?.find(t => /^W\d{2}$/i.test(t) || /^(DEC|JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV)/i.test(t));
    if (sprintTag) return sprintTag.toUpperCase();
    const descSprintMatch = c.description?.match(/\*\*Sprint:\*\*\s*([A-Za-z0-9–\s]+)/);
    if (descSprintMatch) return descSprintMatch[1].split(' ')[0].trim().toUpperCase();
    return 'NO SPRINT';
  };

  // Helper for filtering cards in Kanban columns based on active P1/P2/Epic/Sprint filters
  const getFilteredCardsForColumn = (colId: string) => {
    return cards.filter(c => {
      if (c.columnId !== colId) return false;

      // Filter by Team Member (Multiselect)
      if (selectedMemberFilters.length > 0) {
        const matchesAnyMember = selectedMemberFilters.some(mId => 
          c.responsibleId === mId ||
          c.accountableId === mId ||
          c.consultedIds?.includes(mId) ||
          c.informedIds?.includes(mId)
        );
        if (!matchesAnyMember) return false;
      }

      // Filter by Phase
      if (selectedPhaseFilter !== 'all') {
        const pIdx = selectedPhaseFilter.replace('p', '');
        const matchesPhaseId = c.phaseId === selectedPhaseFilter || c.phaseId === `phase-${pIdx}`;
        const matchesPhaseTag = c.tags.some(t => t.toLowerCase().includes(`faza ${pIdx}`) || t.toLowerCase().includes(`phase ${pIdx}`));
        if (!matchesPhaseId && !matchesPhaseTag) return false;
      }

      // Filter by Stream
      if (selectedStreamFilter !== 'all') {
        const matchesStream = c.stream === selectedStreamFilter;
        const matchesStreamTag = c.tags.some(t => t.toLowerCase().includes(selectedStreamFilter.toLowerCase()));
        if (!matchesStream && !matchesStreamTag) return false;
      }

      // Filter by Epic
      if (selectedEpicFilter !== 'all') {
        const cardEpic = getCardEpic(c);
        if (cardEpic !== selectedEpicFilter.toUpperCase()) return false;
      }

      // Filter by Sprint
      if (selectedSprintFilter !== 'all') {
        const cardSprint = getCardSprint(c);
        if (cardSprint !== selectedSprintFilter.toUpperCase()) return false;
      }

      return true;
    }).sort((a, b) => a.position - b.position);
  };

  const currentProjectBoards = boards.filter(b => b.projectId === selectedProjectId);

  if (!isLoggedIn) {
    return (
      <div className="w-full h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center p-4 font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden p-8"
        >
          {/* Logo */}
          <div className="flex flex-col items-center mb-6">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-100 dark:shadow-none mb-3">
              <Layers size={24} className="text-white rotate-12" />
            </div>
            <h2 className="text-2xl font-display font-black text-slate-800 dark:text-slate-100 tracking-tight text-center">
              SmartPM <span className="text-indigo-600 dark:text-indigo-400 font-medium">AI Studio</span>
            </h2>
            <p className="text-xs text-slate-400 dark:text-slate-500 font-medium text-center mt-1">
              Next-Generation AI Project Management Office
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Username / Role
              </label>
              <input
                type="text"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                className="w-full text-xs text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none transition-all"
                placeholder="Username"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full text-xs text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none transition-all"
                placeholder="Password"
                required
              />
            </div>

            {loginError && (
              <p className="text-xs text-rose-500 font-medium">{loginError}</p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400 text-white text-xs font-extrabold py-3 px-4 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              {isLoggingIn ? (
                <span>Initializing Workspace...</span>
              ) : (
                <>
                  <span>Sign In & Load Workspace</span>
                  <ArrowRight size={14} />
                </>
              )}
            </button>
          </form>

          {/* Demo Login */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-slate-200 dark:border-slate-800" />
            </div>
            <div className="relative flex justify-center text-[10px] font-bold uppercase tracking-wider">
              <span className="bg-white dark:bg-slate-900 px-3 text-slate-400 dark:text-slate-500">Or Quick Start</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleLogin()}
            disabled={isLoggingIn}
            className="w-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer border border-slate-200 dark:border-slate-700"
          >
            <Sparkles size={14} className="text-amber-500 animate-pulse" />
            <span>Demo Access (Auto-Reset Database)</span>
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-slate-50 font-sans border-4 border-slate-200">
      {/* Top Navbar / Header */}
      <header className="relative z-50 min-h-[3.5rem] bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 px-3 sm:px-5 py-2 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 shrink-0 shadow-xs transition-colors overflow-visible">
        {/* LEFT GROUP: Title, Brand & Unified Workspace Selector */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Title & Brand */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center shadow-md shadow-indigo-100 dark:shadow-none shrink-0">
              <Layers size={16} className="text-white rotate-12" />
            </div>
            <div className="hidden lg:block">
              <h1 className="text-sm sm:text-base font-display font-extrabold text-slate-800 dark:text-slate-100 tracking-tight leading-none">
                SmartPM <span className="text-indigo-600 dark:text-indigo-400 font-normal">AI Studio</span>
              </h1>
              <p className="text-[8px] font-mono text-slate-400 dark:text-slate-500 font-bold uppercase tracking-widest mt-0.5">v1.0 Architecture</p>
            </div>
          </div>

          {/* Unified Workspace Selector (Project / Board) */}
          <div className="flex items-center bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700/80 rounded-xl p-1 shadow-2xs">
            {/* Project Selector Dropdown */}
            <div className="flex items-center gap-1.5 px-2 py-0.5">
              <Briefcase size={12} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
              {projects.length > 0 ? (
                <select
                  value={selectedProjectId}
                  onChange={(e) => handleSelectProject(e.target.value)}
                  className="bg-transparent text-xs font-black text-indigo-950 dark:text-indigo-100 focus:outline-none cursor-pointer pr-1 max-w-[110px] sm:max-w-[150px] truncate"
                  title="Select active project"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">
                      {p.name}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs text-slate-400">Create a project</span>
              )}
            </div>

            <span className="text-slate-300 dark:text-slate-600 font-bold text-xs px-0.5">/</span>

            {/* Board Selector Dropdown */}
            <div className="flex items-center gap-1.5 px-2 py-0.5">
              <Trello size={12} className="text-slate-500 dark:text-slate-400 shrink-0" />
              {currentProjectBoards.length > 0 ? (
                <select
                  value={selectedBoardId}
                  onChange={(e) => handleSelectBoard(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer pr-1 max-w-[110px] sm:max-w-[150px] truncate"
                  title="Select active board"
                >
                  {currentProjectBoards.map((b) => (
                    <option key={b.id} value={b.id} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">
                      {b.name}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs text-slate-400 italic">No boards</span>
              )}
            </div>
          </div>

          {/* Quick Create Button & Menu (+ New) */}
          <div className="relative shrink-0 z-30">
            {isCreatingProject ? (
              <form onSubmit={handleCreateProject} className="flex gap-1 items-center bg-white dark:bg-slate-800 p-1 rounded-xl border border-indigo-300 dark:border-indigo-700 shadow-md">
                <input
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="New project..."
                  className="text-xs text-slate-700 dark:text-slate-200 bg-transparent px-1.5 py-0.5 focus:outline-none font-medium w-28"
                  autoFocus
                  required
                />
                <button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-2 py-0.5 rounded-lg transition-colors cursor-pointer">
                  Save
                </button>
                <button type="button" onClick={() => setIsCreatingProject(false)} className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 px-1 py-0.5 cursor-pointer">
                  ✕
                </button>
              </form>
            ) : isCreatingBoard ? (
              <form onSubmit={handleCreateBoard} className="flex gap-1 items-center bg-white dark:bg-slate-800 p-1 rounded-xl border border-indigo-300 dark:border-indigo-700 shadow-md">
                <input
                  type="text"
                  value={newBoardName}
                  onChange={(e) => setNewBoardName(e.target.value)}
                  placeholder="New board..."
                  className="text-xs text-slate-700 dark:text-slate-200 bg-transparent px-1.5 py-0.5 focus:outline-none font-medium w-24"
                  autoFocus
                  required
                />
                <select
                  value={newBoardTemplate}
                  onChange={(e) => setNewBoardTemplate(e.target.value as any)}
                  className="text-xs text-slate-700 dark:text-slate-200 bg-transparent border-l border-slate-200 dark:border-slate-700 px-1 py-0.5 focus:outline-none cursor-pointer"
                >
                  <option value="kanban">Kanban</option>
                  <option value="backlog">Backlog</option>
                  <option value="bugs">Bugs</option>
                  <option value="raci">RACI</option>
                </select>
                <button type="submit" className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-2 py-0.5 rounded-lg transition-colors cursor-pointer">
                  Add
                </button>
                <button type="button" onClick={() => setIsCreatingBoard(false)} className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 px-1 py-0.5 cursor-pointer">
                  ✕
                </button>
              </form>
            ) : (
              <div className="relative">
                <button
                  onClick={() => setIsQuickAddMenuOpen(!isQuickAddMenuOpen)}
                  className="text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/80 border border-indigo-200/80 dark:border-indigo-800/80 text-indigo-700 dark:text-indigo-300 py-1.5 px-2.5 rounded-xl flex items-center gap-1 transition-all cursor-pointer shadow-2xs"
                  title="Quick create project or board"
                >
                  <Plus size={13} />
                  <span>New</span>
                  <ChevronDown size={12} className={`transition-transform ${isQuickAddMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {isQuickAddMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsQuickAddMenuOpen(false)} />
                    <div
                      className="absolute left-0 mt-1.5 w-48 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xl py-1.5 z-50 text-xs font-semibold ring-1 ring-black/5"
                    >
                      <button
                        onClick={() => {
                          setIsCreatingProject(true);
                          setIsQuickAddMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-700/80 flex items-center gap-2 cursor-pointer"
                      >
                        <Briefcase size={13} className="text-indigo-600" />
                        <span>New Project</span>
                      </button>
                      <button
                        onClick={() => {
                          setIsCreatingBoard(true);
                          setIsQuickAddMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-700/80 flex items-center gap-2 cursor-pointer border-t border-slate-100 dark:border-slate-700/50"
                      >
                        <FolderPlus size={13} className="text-indigo-600" />
                        <span>New Board in Project</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* MIDDLE GROUP: AI & SpecDev Suite */}
        <div className="flex items-center gap-1.5 bg-slate-900 dark:bg-slate-950 p-1 rounded-2xl border border-indigo-900/60 shadow-inner shrink-0">
          {/* PMO AI Use Cases Button */}
          <button
            onClick={() => setIsPmoAiOpen(true)}
            className="bg-gradient-to-r from-indigo-700 to-indigo-900 hover:from-indigo-600 hover:to-indigo-800 text-white text-xs font-extrabold py-1.5 px-3 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-md border border-indigo-400/40"
            title="Otvori PMO AI Use Cases Studio (Meeting Minutes, WBS, SOR, Status Report, Master Compiler)"
          >
            <Sparkles size={14} className="text-amber-300 animate-pulse" />
            <span className="hidden sm:inline font-display">PM_AI_UC</span>
            <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-amber-400/20 text-amber-200 border border-amber-300/30 uppercase font-black">
              AI
            </span>
          </button>

          {/* SpecDev Center Button */}
          <button
            onClick={() => setIsSpecDevOpen(true)}
            className="bg-slate-800/90 hover:bg-indigo-950 text-white text-xs font-extrabold py-1.5 px-2.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer hover:border-indigo-500/50 border border-slate-700/60"
            title="Open SpecDev Center for technical specs, Gherkin acceptance tests, and versioning"
          >
            <FileCode2 size={14} className="text-indigo-400" />
            <span className="hidden md:inline">SpecDev</span>
            <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-indigo-900/90 text-indigo-200 border border-indigo-700/80 uppercase">
              Specs
            </span>
          </button>

          {/* Integrations & Webhook Hub Button */}
          <button
            onClick={() => setIsIntegrationsModalOpen(true)}
            className="bg-slate-800/90 hover:bg-indigo-950 text-emerald-300 text-xs font-extrabold py-1.5 px-2.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer hover:border-emerald-500/50 border border-slate-700/60"
            title="Open Integrations & Webhook Automation Hub Simulator"
          >
            <Webhook size={14} className="text-emerald-400" />
            <span className="hidden md:inline">Hub Simulator</span>
            <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/80 uppercase font-bold">
              Hub
            </span>
          </button>

          {/* AI Board Report Trigger */}
          {selectedBoardId && (
            <button
              onClick={handleGenerateSummary}
              disabled={isReportLoading || columns.length === 0}
              className="bg-slate-800/90 hover:bg-indigo-950 disabled:opacity-40 text-indigo-200 text-xs font-semibold py-1.5 px-2.5 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer border border-slate-700/60"
              title="Generate Smart AI Project Analysis Report"
            >
              <Sparkles size={13} className={`text-amber-400 ${isReportLoading ? "animate-spin" : ""}`} />
              <span className="hidden xl:inline">{isReportLoading ? 'Analyzing...' : 'Report'}</span>
            </button>
          )}
        </div>

        {/* RIGHT GROUP: Tools, Team Members & System Controls */}
        <div className="flex items-center gap-1.5 shrink-0 ml-auto">
          {/* Active Team Members Pill */}
          {selectedBoardId && (
            <div
              onClick={handleOpenEditMembers}
              className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700/80 border border-slate-200/80 dark:border-slate-700/80 rounded-xl px-2 py-1 shadow-2xs cursor-pointer transition-colors"
              title="Manage project team members"
            >
              <Users size={12} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
              <div className="flex items-center -space-x-1.5">
                {currentStrategicData.members && currentStrategicData.members.length > 0 ? (
                  currentStrategicData.members.slice(0, 3).map((member: any) => (
                    <div
                      key={member.id}
                      className={`w-5 h-5 rounded-full ${member.color || 'bg-indigo-600'} border-2 border-white dark:border-slate-900 flex items-center justify-center text-[7px] text-white font-extrabold shadow-2xs`}
                      title={`${member.name} (${member.role})`}
                    >
                      {member.initials}
                    </div>
                  ))
                ) : (
                  <span className="text-[10px] text-slate-400 italic">Members</span>
                )}
                {currentStrategicData.members && currentStrategicData.members.length > 3 && (
                  <span className="text-[9px] font-bold text-slate-500 ml-1">
                    +{currentStrategicData.members.length - 3}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Quick Actions / Tools Menu (Tools ▾) */}
          {selectedBoardId && (
            <div className="relative shrink-0 z-30">
              <button
                onClick={() => setIsToolsMenuOpen(!isToolsMenuOpen)}
                className="text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 py-1.5 px-2.5 rounded-xl flex items-center gap-1 transition-all cursor-pointer shadow-2xs"
                title="Additional tools and board actions"
              >
                <Wrench size={13} className="text-slate-500 dark:text-slate-400" />
                <span className="hidden sm:inline">Tools</span>
                <ChevronDown size={11} className={`transition-transform ${isToolsMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isToolsMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsToolsMenuOpen(false)} />
                  <div
                    className="absolute right-0 mt-1.5 w-52 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xl py-1.5 z-50 text-xs font-semibold ring-1 ring-black/5"
                  >
                    {columns.length > 0 && (
                      <button
                        onClick={() => {
                          setIsImportModalOpen(true);
                          setIsToolsMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-700/80 flex items-center gap-2 cursor-pointer"
                      >
                        <Layers size={13} className="text-indigo-600" />
                        <span>Import Tasks to Backlog</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setIsPmoAiOpen(true);
                        setIsToolsMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-indigo-700 dark:text-indigo-300 font-extrabold hover:bg-indigo-50 dark:hover:bg-slate-700/80 flex items-center gap-2 cursor-pointer border-t border-slate-100 dark:border-slate-700/50"
                    >
                      <Sparkles size={13} className="text-amber-500" />
                      <span>PM_AI_UC Studio</span>
                    </button>

                    <button
                      onClick={() => {
                        handleOpenEditMembers();
                        setIsToolsMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-700/80 flex items-center gap-2 cursor-pointer border-t border-slate-100 dark:border-slate-700/50"
                    >
                      <Users size={13} className="text-indigo-600" />
                      <span>Manage Team Members</span>
                    </button>

                    <button
                      onClick={() => {
                        setIsHelpOpen(true);
                        setIsToolsMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-indigo-600 dark:text-indigo-400 font-bold hover:bg-indigo-50 dark:hover:bg-slate-700/80 flex items-center gap-2 cursor-pointer border-t border-slate-100 dark:border-slate-700/50"
                    >
                      <HelpCircle size={13} />
                      <span>Help & Documentation</span>
                    </button>

                    <button
                      onClick={async () => {
                        setIsToolsMenuOpen(false);
                        if (window.confirm("Are you sure you want to reset all cards, boards, and specifications to their initial factory setup? This action is permanent.")) {
                          try {
                            const res = await fetch('/api/reset', { method: 'POST' });
                            if (res.ok) {
                              await fetchInitialData();
                              alert("Workspace successfully reset to factory defaults!");
                            } else {
                              alert("Failed to reset database.");
                            }
                          } catch (err) {
                            console.error(err);
                            alert("Error resetting database.");
                          }
                        }
                      }}
                      className="w-full text-left px-3 py-2 text-rose-600 dark:text-rose-400 font-bold hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center gap-2 cursor-pointer border-t border-slate-100 dark:border-slate-700/50"
                    >
                      <RefreshCw size={13} />
                      <span>Factory Reset Workspace</span>
                    </button>

                    {currentProjectBoards.length > 1 && (
                      <button
                        onClick={() => {
                          handleDeleteBoard();
                          setIsToolsMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center gap-2 cursor-pointer border-t border-slate-100 dark:border-slate-700/50"
                      >
                        <Trash2 size={13} />
                        <span>Delete Current Board</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Help Center Trigger */}
          <button
            onClick={() => setIsHelpOpen(true)}
            className="py-1.5 px-2.5 border border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900 rounded-xl transition-all shadow-2xs cursor-pointer flex items-center gap-1.5 shrink-0 text-xs font-extrabold"
            title="Open SmartPM documentation and user guide"
          >
            <HelpCircle size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span className="hidden sm:inline">Help</span>
          </button>

          {/* Notification Bell Trigger */}
          {selectedBoardId && (
            <button
              onClick={() => setIsNotificationsOpen(true)}
              className="p-1.5 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl transition-all shadow-2xs cursor-pointer flex items-center justify-center shrink-0 relative"
              title="Show notifications"
            >
              <Bell size={14} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-600 text-white font-bold font-mono text-[8px] h-3.5 w-3.5 rounded-full flex items-center justify-center ring-2 ring-white dark:ring-slate-900 animate-pulse select-none">
                  {unreadCount}
                </span>
              )}
            </button>
          )}

          {/* Dark / Light Mode Toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-1.5 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl transition-all shadow-2xs cursor-pointer flex items-center justify-center shrink-0"
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {darkMode ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} />}
          </button>

          {/* Logout / Simulated Reset Button */}
          <button
            onClick={handleLogout}
            className="p-1.5 border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/40 rounded-xl transition-all shadow-2xs cursor-pointer flex items-center justify-center shrink-0"
            title="Odjavi se i resetuj na početno stanje"
          >
            <LogOut size={14} />
          </button>
        </div>
      </header>

      {/* Persistent Project View Selector Sub-Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-indigo-600 font-mono uppercase tracking-widest bg-indigo-50 px-2 py-0.5 rounded">
                {projects.find(p => p.id === selectedProjectId)?.name || 'Project: Semantra'}
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Status: Active" />
              <span className="text-[10px] text-slate-400 font-medium">Status: Active Workspace</span>
            </div>
            <h2 className="text-sm font-extrabold text-slate-700 tracking-tight mt-0.5 flex items-center gap-2">
              <span>{activeBoard ? activeBoard.name : 'Workspace'}</span>
              <span className="text-[10px] text-slate-400 font-normal">| {columns.length} columns • {cards.length} tasks</span>
            </h2>
          </div>
        </div>

        {/* Unified 4-Tier View Switcher */}
        <div className="flex items-center gap-2 bg-slate-100/80 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/40 dark:border-slate-700/50">
          <button
            type="button"
            onClick={() => setActiveTab('program')}
            className={`text-xs font-bold px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'program'
                ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Building2 size={13} />
            <span>Program Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('roadmap')}
            className={`text-xs font-bold px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'roadmap'
                ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <TrendingUp size={13} />
            <span>Project Overview</span>
          </button>
          
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`text-xs font-bold px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <LayoutGrid size={13} />
            <span>Operational Analytics</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('kanban')}
            className={`text-xs font-bold px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'kanban'
                ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Trello size={13} />
            <span>Kanban Execution</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('table')}
            className={`text-xs font-bold px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'table'
                ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-300 shadow-xs font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <List size={13} />
            <span>Tabela / Table View</span>
          </button>
        </div>
      </div>

      {/* Main Content Area styled as a Bento Grid */}
      <main className="flex-1 p-5 grid grid-cols-12 gap-5 overflow-hidden">
        {activeTab === 'program' ? (
          <ProgramOverview
            projects={projects}
            boards={boards}
            allCards={allCardsList}
            allColumns={allColumnsList}
            onSelectProject={(projId) => {
              handleSelectProject(projId);
              setActiveTab('roadmap');
            }}
            onSelectBoard={(boardId) => {
              handleSelectBoard(boardId);
              setActiveTab('kanban');
            }}
            onOpenCardDetails={(card) => {
              setActiveCard(card);
            }}
          />
        ) : activeTab === 'roadmap' ? (
          /* STRATEGIC OVERVIEW (Phases & Streams) */
          <div className="col-span-12 grid grid-cols-12 gap-6 overflow-y-auto pr-1 h-full pb-10">
            {/* LEFT SIDE: Project Definition & Phases Timeline (col-span-12 lg:col-span-8) */}
            <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
              {/* CARD 1: Project Definition */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between relative overflow-hidden">
                <div className="absolute right-0 top-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl" />
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                        <Briefcase size={16} />
                      </div>
                      <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-display">Project Definition & Scope</h3>
                    </div>
                    {selectedBoardId && (
                      <button
                        onClick={handleOpenEditStrategic}
                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 transition-all cursor-pointer flex items-center gap-1 border border-indigo-100/50"
                      >
                        <Sliders size={11} />
                        Edit Strategy
                      </button>
                    )}
                  </div>
                  <h4 className="text-lg font-extrabold text-slate-800 tracking-tight font-display mb-2">
                    {activeBoard ? activeBoard.name : 'Workspace'}
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-3xl mb-4">
                    {currentStrategicData.description}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">Project Sponsor</span>
                    <span className="text-xs font-bold text-slate-700">{currentStrategicData.sponsor}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">Total Budget</span>
                    <span className="text-xs font-bold text-indigo-600 font-mono">{currentStrategicData.budget}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">Total Progress</span>
                    <span className="text-xs font-bold text-emerald-600 font-mono">
                      {projectPhases.length > 0 
                        ? `${Math.round(projectPhases.reduce((sum, p) => sum + p.progress, 0) / projectPhases.length)}% Completed`
                        : '0% Completed'}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">Tech Stack</span>
                    <span className="text-xs font-bold text-slate-700">React + Express + Gemini</span>
                  </div>
                </div>
              </div>

              {/* CARD 2: Project Phases (Interactive Roadmap Timeline) */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex-1 flex flex-col">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                      <Milestone size={16} />
                    </div>
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-display">Strategic Project Phases</h3>
                  </div>
                  {projectPhases.length > 0 && (
                    <span className="text-[10px] text-slate-400 font-semibold italic">Click phase for details</span>
                  )}
                </div>

                {projectPhases.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center py-10 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 p-6">
                    <Milestone size={24} className="text-slate-300 mb-2" />
                    <span className="text-xs font-bold text-slate-600">No strategic phases defined</span>
                    <p className="text-[11px] text-slate-400 mt-1 max-w-sm">
                      Strategic phases and objectives help visualize high-level roadmaps. Click "Edit Strategy" button above to create initial phases and milestones for this project.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Horizontal Timeline Steps */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                      {projectPhases.map((phase, idx) => {
                        const isSelected = idx === safeSelectedPhase;
                        return (
                          <button
                            key={phase.id}
                            onClick={() => setSelectedPhase(idx)}
                            className={`p-3.5 rounded-xl border text-left transition-all relative overflow-hidden flex flex-col justify-between cursor-pointer ${
                              isSelected
                                ? 'border-indigo-500 bg-indigo-50/20 shadow-xs animate-glow-soft'
                                : 'border-slate-100 hover:border-slate-200 bg-slate-50/50 hover:bg-slate-50'
                            }`}
                          >
                            {/* Status badge top right */}
                            <div className="flex justify-between items-start w-full mb-2">
                              <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider font-mono ${
                                phase.status === 'completed' ? 'bg-emerald-100 text-emerald-800' :
                                phase.status === 'active' ? 'bg-amber-100 text-amber-800 animate-pulse' :
                                'bg-slate-100 text-slate-500'
                              }`}>
                                {phase.status === 'completed' ? 'Completed' :
                                 phase.status === 'active' ? 'Active' : 'Planned'}
                              </span>
                              <span className="text-[10px] font-bold font-mono text-slate-400">
                                {phase.progress}%
                              </span>
                            </div>

                            <div>
                              <h4 className={`text-xs font-bold font-display ${isSelected ? 'text-indigo-900' : 'text-slate-700'}`}>
                                {phase.shortName}
                              </h4>
                              <span className="text-[9px] text-slate-400 block font-mono mt-0.5">{phase.timeline}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Selected Phase Detail Board */}
                    {projectPhases[safeSelectedPhase] && (
                      <div className="bg-slate-50/80 border border-slate-100 rounded-xl p-4 flex-1 flex flex-col md:flex-row gap-5">
                        <div className="flex-1 space-y-3">
                          <div>
                            <span className="text-[9px] font-extrabold uppercase tracking-widest text-indigo-600 font-mono block">
                              Selected Phase Details
                            </span>
                            <h4 className="text-sm font-extrabold text-slate-800 font-display mt-0.5">
                              {projectPhases[safeSelectedPhase].name}
                            </h4>
                          </div>
                          <p className="text-xs text-slate-500 leading-relaxed">
                            {projectPhases[safeSelectedPhase].description}
                          </p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            <span className="text-[9px] text-slate-400 font-bold uppercase font-mono mr-1 self-center">Active workstreams:</span>
                            {projectPhases[safeSelectedPhase].streamsInvolved && projectPhases[safeSelectedPhase].streamsInvolved.length > 0 ? (
                              projectPhases[safeSelectedPhase].streamsInvolved.map(stream => (
                                <span key={stream} className="text-[9px] font-bold font-display px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                                  {stream}
                                </span>
                              ))
                            ) : (
                              <span className="text-[9px] text-slate-400 italic font-medium">No workstreams selected</span>
                            )}
                          </div>
                        </div>

                        {/* Milestones list for selected phase */}
                        <div className="w-full md:w-64 bg-white border border-slate-200/60 rounded-xl p-3.5 space-y-2.5">
                          <span className="text-[9px] font-bold text-slate-400 uppercase block tracking-wider font-mono">
                            Key Milestones
                          </span>
                          <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                            {projectPhases[safeSelectedPhase].milestones && projectPhases[safeSelectedPhase].milestones.length > 0 ? (
                              projectPhases[safeSelectedPhase].milestones.map((m, i) => (
                                <div key={i} className="flex items-center gap-2.5">
                                  <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                                    m.done ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'
                                  }`}>
                                    <CheckCircle2 size={11} className={m.done ? "text-emerald-600" : "text-slate-300"} />
                                  </div>
                                  <span className={`text-[10.5px] font-medium leading-tight ${m.done ? 'text-slate-500 line-through' : 'text-slate-700'}`}>
                                    {m.name}
                                  </span>
                                </div>
                              ))
                            ) : (
                              <span className="text-[10.5px] text-slate-400 italic block">No milestones defined</span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* RIGHT SIDE: Workstreams & Health metrics (col-span-12 lg:col-span-4) */}
            <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
              
              {/* CARD 3: Workstreams Module */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                      <Users size={16} />
                    </div>
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-display">Active Workstreams</h3>
                  </div>
                  <p className="text-[11px] text-slate-400 font-medium mb-4 leading-relaxed">
                    Workflow is divided into parallel streams. Each stream is linked to specific tags on the Kanban board.
                  </p>

                  <div className="space-y-4">
                    {[
                      { id: 'Design', name: 'Design & UX (Figma)', lead: 'Ana (AS)', color: 'bg-pink-500', iconColor: 'text-pink-600' },
                      { id: 'Backend', name: 'Backend & DB (Express)', lead: 'Slavisa (JD)', color: 'bg-blue-500', iconColor: 'text-blue-600' },
                      { id: 'Frontend', name: 'Frontend Dev (Vite)', lead: 'Marko (MK)', color: 'bg-emerald-500', iconColor: 'text-emerald-600' },
                      { id: 'DevOps', name: 'DevOps & Cloud Run', lead: 'Marko (MK)', color: 'bg-amber-500', iconColor: 'text-amber-600' }
                    ].map(stream => {
                      const metrics = getStreamMetrics(stream.id);
                      return (
                        <div key={stream.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-2">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="text-[11px] font-bold text-slate-800 block leading-tight">{stream.name}</span>
                              <span className="text-[9px] text-slate-400 font-medium">Lead: {stream.lead}</span>
                            </div>
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded font-mono bg-white border border-slate-100 text-slate-600 shrink-0">
                              {metrics.totalSP} SP • {metrics.total} tasks
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-[9px] font-bold text-slate-500">
                              <span>Stream progress</span>
                              <span>{metrics.progress}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${stream.color} rounded-full`}
                                style={{ width: `${metrics.progress}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* CARD 4: Strategic Alignment Matrix Summary */}
              <div className="bg-indigo-950 rounded-2xl p-5 text-white shadow-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-white/10 text-indigo-300 rounded-lg">
                        <LayoutGrid size={16} />
                      </div>
                      <h3 className="text-xs font-bold text-indigo-200 uppercase tracking-wider font-display">Strategic Matrix (P3)</h3>
                    </div>
                    <span className="text-[9px] font-mono font-bold bg-indigo-900 text-indigo-300 px-2 py-0.5 rounded-md border border-indigo-700/60">
                      Live Dynamic
                    </span>
                  </div>
                  <p className="text-[11px] text-indigo-200 font-medium mb-3 leading-relaxed">
                    Interactive matrix of deliverable cards by phase and workstream. Click any cell to inspect linked cards.
                  </p>

                  <div className="space-y-2">
                    {/* Header */}
                    <div className="grid grid-cols-4 gap-1.5 text-center text-[8px] font-mono font-bold text-indigo-300 pb-1">
                      <span>DES/UX</span>
                      <span>BACKEND</span>
                      <span>FRONT</span>
                      <span>DEVOPS</span>
                    </div>

                    {[
                      { id: 'p1', name: 'P1: Discovery', label: 'Faza 1' },
                      { id: 'p2', name: 'P2: MVP Dev', label: 'Faza 2' },
                      { id: 'p3', name: 'P3: Integrations', label: 'Faza 3' },
                      { id: 'p4', name: 'P4: QA & Launch', label: 'Faza 4' }
                    ].map((phaseObj) => {
                      const streams = ['Design', 'Backend', 'Frontend', 'DevOps'];

                      return (
                        <div key={phaseObj.id} className="flex items-center justify-between gap-2 bg-white/5 rounded-lg p-2 border border-white/5">
                          <span className="text-[9px] font-bold text-indigo-100 truncate w-20">{phaseObj.name}</span>
                          <div className="flex gap-1.5">
                            {streams.map((st) => {
                              // Filter cards for this exact phase and stream
                              const matched = cards.filter(c => {
                                const pIdx = phaseObj.id.replace('p', '');
                                const matchesPhase = c.phaseId === phaseObj.id || c.phaseId === `phase-${pIdx}` || c.tags.some(t => t.toLowerCase().includes(`faza ${pIdx}`) || t.toLowerCase().includes(`phase ${pIdx}`));
                                const matchesStream = c.stream === st || (st === 'Design' && c.tags.some(t => ['Dizajn', 'UI', 'Figma', 'Design'].includes(t))) || (st === 'Backend' && c.tags.some(t => ['Baza', 'Backend', 'Express'].includes(t))) || (st === 'Frontend' && c.tags.some(t => ['Frontend', 'Vite', 'React'].includes(t))) || (st === 'DevOps' && c.tags.some(t => ['DevOps', 'Cloud', 'Deploy'].includes(t)));
                                return matchesPhase && matchesStream;
                              });

                              const doneCount = matched.filter(c => {
                                const lastCol = columns[columns.length - 1];
                                return lastCol && c.columnId === lastCol.id;
                              }).length;

                              const hasCards = matched.length > 0;
                              const isAllDone = hasCards && doneCount === matched.length;

                              return (
                                <button
                                  key={st}
                                  onClick={() => setMatrixCellModalData({
                                    phaseId: phaseObj.id,
                                    phaseName: phaseObj.name,
                                    streamId: st,
                                    streamName: st,
                                    matchedCards: matched
                                  })}
                                  className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 text-[8px] font-bold font-mono transition-all cursor-pointer ${
                                    isAllDone ? 'bg-emerald-500/90 text-white shadow-xs' :
                                    hasCards ? 'bg-sky-400/90 text-indigo-950 font-extrabold animate-pulse' :
                                    'bg-white/10 text-indigo-300 hover:bg-white/20'
                                  }`}
                                  title={`${phaseObj.name} x ${st}: ${matched.length} cards (${doneCount} completed). Click to inspect.`}
                                >
                                  {hasCards ? matched.length : '0'}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10 flex gap-2">
                  <button
                    onClick={() => setIsIntegrationsModalOpen(true)}
                    className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-md"
                  >
                    <Webhook size={13} />
                    <span>Hub Simulator & Webhooks</span>
                  </button>
                </div>
              </div>

            </div>
          </div>
        ) : activeTab === 'dashboard' ? (
          /* Full-width Bento Grid Dashboard */
          <div className="col-span-12 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 overflow-y-auto pr-1 h-full pb-10">
            
            {/* CARD 1: Boards overview & stats */}
            <div id="bento-card-boards" className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between shadow-xs">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                    <Briefcase size={16} />
                  </div>
                  <h3 className="text-xs font-bold text-slate-800 font-display">Active Boards & Projects</h3>
                </div>
                <p className="text-[11px] text-slate-400 font-medium mb-4 leading-relaxed">
                  Select a workspace or create a new board to manage tasks and collaborate with teammates.
                </p>

                {/* Boards List */}
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {boards.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleSelectBoard(b.id)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        b.id === selectedBoardId
                          ? 'border-indigo-200 bg-indigo-50/40 text-indigo-900 shadow-2xs font-semibold'
                          : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50 text-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <div className={`w-2 h-2 rounded-full ${b.id === selectedBoardId ? 'bg-indigo-600' : 'bg-slate-300'}`} />
                        <span className="text-xs font-bold truncate">{b.name}</span>
                      </div>
                      <span className="text-[9px] font-mono font-bold bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-md shrink-0">
                        SPR-24
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Progress Summary Card */}
              <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-500 font-display font-medium">Project Progress</span>
                  <span className="font-bold text-indigo-600 font-mono">
                    {(() => {
                      const total = cards.length;
                      if (total === 0) return '0%';
                      const doneCol = columns[columns.length - 1];
                      if (!doneCol) return '0%';
                      const doneCount = cards.filter(c => c.columnId === doneCol.id).length;
                      return `${Math.round((doneCount / total) * 100)}%`;
                    })()}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 transition-all duration-500 rounded-full"
                    style={{
                      width: `${(() => {
                        const total = cards.length;
                        if (total === 0) return 0;
                        const doneCol = columns[columns.length - 1];
                        if (!doneCol) return 0;
                        const doneCount = cards.filter(c => c.columnId === doneCol.id).length;
                        return Math.round((doneCount / total) * 100);
                      })()}%`
                    }}
                  />
                </div>
                <div className="flex justify-between text-[9px] text-slate-400 font-medium pt-1">
                  <span>TOTAL: {cards.length} tasks</span>
                  <span>COMPLETED: {(() => {
                    const doneCol = columns[columns.length - 1];
                    return doneCol ? cards.filter(c => c.columnId === doneCol.id).length : 0;
                  })()}</span>
                </div>
              </div>
            </div>

            {/* CARD 2: Active & Urgent Tasks (col-span-1 md:col-span-2) */}
            <div id="bento-card-active-tasks" className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs md:col-span-2 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                      <Activity size={16} />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-800 font-display">Active & Urgent Tasks</h3>
                      <p className="text-[10px] text-slate-400 font-medium">Tasks in progress with highest priority and story points</p>
                    </div>
                  </div>
                  <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2.5 py-1 rounded-lg font-mono">
                    In progress: {cards.filter(c => {
                      const doneCol = columns[columns.length - 1];
                      return doneCol ? c.columnId !== doneCol.id : true;
                    }).length}
                  </span>
                </div>

                {/* Active Cards List */}
                <div className="mt-4 space-y-2 max-h-80 overflow-y-auto pr-1">
                  {cards
                    .filter((c) => {
                      const doneCol = columns[columns.length - 1];
                      return doneCol ? c.columnId !== doneCol.id : true;
                    })
                    .sort((a, b) => (b.storyPoints || 0) - (a.storyPoints || 0))
                    .slice(0, 6)
                    .map((card) => {
                      const colName = columns.find((col) => col.id === card.columnId)?.name || 'Planned';
                      // Calculate subtask progress
                      const cardSubtasks = subtasks.filter(s => s.cardId === card.id);
                      const totalSub = cardSubtasks.length;
                      const completedSub = cardSubtasks.filter(s => s.isCompleted).length;
                      const progressVal = totalSub > 0 ? Math.round((completedSub / totalSub) * 100) : (card.progress || 0);

                      return (
                        <div
                          key={card.id}
                          onClick={() => setActiveCard(card)}
                          className="group p-3 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/10 cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs hover:shadow-xs"
                        >
                          <div className="flex-1 space-y-1.5 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-500 font-display">
                                {colName}
                              </span>
                              {card.storyPoints && (
                                <span className="text-[9px] font-bold font-mono px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                                  {card.storyPoints} SP
                                </span>
                              )}
                              {card.difficulty && (
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                  card.difficulty === 'high' ? 'bg-rose-50 text-rose-700' :
                                  card.difficulty === 'medium' ? 'bg-amber-50 text-amber-700' :
                                  'bg-emerald-50 text-emerald-700'
                                }`}>
                                  {card.difficulty === 'high' ? 'High' : card.difficulty === 'medium' ? 'Medium' : 'Easy'}
                                </span>
                              )}
                            </div>
                            <h4 className="text-xs font-bold text-slate-700 group-hover:text-indigo-950 transition-colors truncate">
                              {card.title}
                            </h4>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            {/* Subtask / Manual Progress */}
                            <div className="flex flex-col items-end gap-1 min-w-[70px]">
                              <span className="text-[10px] font-bold font-mono text-slate-600">
                                {progressVal}%
                              </span>
                              <div className="w-16 h-1 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-indigo-600 rounded-full"
                                  style={{ width: `${progressVal}%` }}
                                />
                              </div>
                            </div>

                            {/* Assignee Circle */}
                            <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[9px] text-slate-600 font-bold" title="Assigned">
                              {(() => {
                                const names = ['Slavisa', 'Marko', 'Ana'];
                                const charSum = card.id ? card.id.charCodeAt(0) : 0;
                                const initial = names[charSum % 3].substring(0, 2).toUpperCase();
                                return initial;
                              })()}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                  {cards.length === 0 && (
                    <div className="text-center py-10 text-slate-400 italic text-xs">
                      No active tasks on this board. Add new cards to appear here.
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400 font-medium">
                <span>* Click any task to open details, subtasks, and comments</span>
                <span className="font-mono text-indigo-600 font-bold">SMART VIEW</span>
              </div>
            </div>

            {/* CARD 3: SmartPM AI Recommendations (Rich Indigo/Blue Dark Theme) */}
            <div id="bento-card-ai-insights" className="bg-indigo-950 rounded-2xl p-5 text-white flex flex-col justify-between shadow-xl relative overflow-hidden">
              <div className="absolute -right-10 -top-10 w-44 h-44 bg-indigo-500/10 rounded-full blur-3xl" />
              
              <div className="relative z-10 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-900/50">
                      <Sparkles size={14} className="text-white animate-pulse" />
                    </div>
                    <h3 className="font-bold text-xs font-display tracking-tight text-white">SmartPM AI Recommendations</h3>
                  </div>
                  <span className="text-[9px] uppercase font-mono font-bold tracking-widest px-2 py-0.5 rounded bg-white/10 border border-white/10 text-indigo-200">
                    AI Active
                  </span>
                </div>

                <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/15 space-y-3">
                  <p className="text-[11px] text-indigo-100 font-semibold">
                    Current board status analysis:
                  </p>
                  
                  {cards.length > 0 ? (
                    <div className="space-y-2 text-[10.5px] text-indigo-200/90 leading-relaxed font-medium">
                      <p>You have <strong className="text-white">{cards.length} tasks</strong> with a total of <strong className="text-white">
                        {cards.reduce((acc, c) => acc + (c.storyPoints || 0), 0)} Story Points
                      </strong>.</p>
                      <p>• Average complexity: <strong className="text-white">
                        {cards.length > 0 ? (cards.reduce((acc, c) => acc + (c.storyPoints || 0), 0) / cards.length).toFixed(1) : '0'} SP
                      </strong> per task.</p>
                      <p>• PM Recommendation: Complete active tasks in <strong className="text-white font-semibold">In Progress</strong> column before importing new items.</p>
                    </div>
                  ) : (
                    <p className="text-[10.5px] text-indigo-200/90 leading-relaxed">
                      No cards found. Run Smart PM Import or create tasks manually for AI suggestions.
                    </p>
                  )}

                  <div className="pt-2 border-t border-white/10 flex justify-between items-center text-[9px] text-indigo-300 font-mono">
                    <span>BURN RATE STATUS</span>
                    <span className="text-emerald-400 font-bold">STABLE</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 relative z-10">
                <button
                  onClick={handleGenerateSummary}
                  disabled={isReportLoading || columns.length === 0}
                  className="w-full bg-white hover:bg-slate-100 disabled:bg-slate-400 text-indigo-950 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg transition-all active:scale-98 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Sparkles size={13} className={isReportLoading ? "animate-spin" : ""} />
                  {isReportLoading ? 'Generating Report...' : 'Generate Smart Report'}
                </button>
              </div>
            </div>

            {/* CARD 4: Bottleneck Diagnosis (Col-span 1) */}
            <div id="bento-card-bottlenecks" className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-1.5 bg-rose-50 text-rose-600 rounded-lg">
                    <AlertCircle size={16} />
                  </div>
                  <h3 className="text-xs font-bold text-slate-800 font-display">Diagnostics & Bottlenecks</h3>
                </div>
                <p className="text-[11px] text-slate-400 font-medium mb-4 leading-relaxed">
                  Smart bottleneck detection in delivery and card accumulation analysis in columns.
                </p>

                {/* Bottleneck evaluation block */}
                {(() => {
                  if (columns.length === 0 || cards.length === 0) {
                    return (
                      <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl text-center">
                        <CheckCircle2 className="mx-auto text-emerald-500 mb-2" size={20} />
                        <span className="text-xs font-bold text-emerald-800 block">No Bottlenecks Detected</span>
                        <p className="text-[10px] text-emerald-600 mt-1">All tasks are flowing smoothly across defined columns.</p>
                      </div>
                    );
                  }

                  // Compute bottleneck (column with most cards that is not the last one)
                  const nonDoneCols = columns.length > 1 ? columns.slice(0, -1) : columns;
                  let maxCards = -1;
                  let bottleneckCol = null;

                  nonDoneCols.forEach(col => {
                    const count = cards.filter(c => c.columnId === col.id).length;
                    if (count > maxCards) {
                      maxCards = count;
                      bottleneckCol = col;
                    }
                  });

                  if (!bottleneckCol || maxCards === 0) {
                    return (
                      <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl text-center">
                        <CheckCircle2 className="mx-auto text-emerald-500 mb-2" size={20} />
                        <span className="text-xs font-bold text-emerald-800 block">Stable Flow</span>
                        <p className="text-[10px] text-emerald-600 mt-1">Tasks are evenly distributed across work phases.</p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-3">
                      <div className="p-3.5 bg-rose-50/50 border border-rose-100 rounded-xl flex items-start gap-3">
                        <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse mt-1.5 shrink-0" />
                        <div>
                          <span className="text-xs font-bold text-slate-700 block">
                            Congestion in column "{bottleneckCol.name}"
                          </span>
                          <span className="text-[10px] text-rose-600 font-bold block mt-0.5">
                            Holding {maxCards} tasks ({Math.round((maxCards / cards.length) * 100)}% of total board)
                          </span>
                        </div>
                      </div>

                      {/* Recommend box */}
                      <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block font-mono">
                          PM ASSISTANT RECOMMENDATION:
                        </span>
                        <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                          Reallocate resources to column <strong className="text-indigo-600">"{bottleneckCol.name}"</strong> to help the team clear bottlenecks and resume steady flow.
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[9px] text-slate-400 font-mono font-medium">
                <span>WORKFLOW DIAGNOSTICS</span>
                <span>UPDATED</span>
              </div>
            </div>

            {/* CARD 5: Team workload & Story Points Allocation (Col-span 1) */}
            <div id="bento-card-workload" className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                    <Users size={16} />
                  </div>
                  <h3 className="text-xs font-bold text-slate-800 font-display">Team Workload</h3>
                </div>
                <p className="text-[11px] text-slate-400 font-medium mb-4 leading-relaxed">
                  Distribution of Story Points and active cards among team members.
                </p>

                {/* Team Workload split */}
                <div className="space-y-3.5">
                  {[
                    { name: 'Slavisa G.', role: 'Lead Developer', initials: 'SG', color: 'bg-blue-500', index: 0 },
                    { name: 'Marko K.', role: 'Full-Stack Developer', initials: 'MK', color: 'bg-emerald-500', index: 1 },
                    { name: 'Ana S.', role: 'UX/UI Designer', initials: 'AS', color: 'bg-amber-500', index: 2 }
                  ].map((member) => {
                    // Compute workload dynamically based on index % 3 allocation
                    const memberCards = cards.filter((c, i) => {
                      const charSum = c.id ? c.id.charCodeAt(0) : i;
                      return charSum % 3 === member.index;
                    });
                    const totalSP = memberCards.reduce((sum, c) => sum + (c.storyPoints || 0), 0);
                    
                    return (
                      <div key={member.name} className="space-y-1.5 p-2 rounded-xl hover:bg-slate-50 transition-colors">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-7 h-7 rounded-full ${member.color} text-white flex items-center justify-center text-[9px] font-bold shadow-xs`}>
                              {member.initials}
                            </div>
                            <div>
                              <span className="text-xs font-bold text-slate-700 block leading-tight">{member.name}</span>
                              <span className="text-[9px] text-slate-400 font-medium">{member.role}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] font-bold text-indigo-600 font-mono block font-semibold">
                              {totalSP} SP
                            </span>
                            <span className="text-[9px] text-slate-400 font-medium block">
                              {memberCards.length} tasks
                            </span>
                          </div>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${member.color} rounded-full`}
                            style={{ width: `${Math.min((totalSP / 20) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[9px] text-slate-400 font-mono font-medium">
                <span>MAX CAPACITY: 20 SP</span>
                <span>STATUS: BALANCED</span>
              </div>
            </div>

          </div>
        ) : activeTab === 'table' ? (
          <TableView
            cards={cards}
            columns={columns}
            subtasks={subtasks}
            members={getBoardMembers(boards.find(b => b.id === selectedBoardId))}
            onOpenCardDetails={setActiveCard}
            onUpdateCard={handleUpdateCard}
            onMoveCard={handleMoveCard}
            onDeleteCard={handleDeleteCard}
            onAddCard={handleAddCard}
            boardName={boards.find(b => b.id === selectedBoardId)?.name || 'Startup Board'}
          />
        ) : (
          <>
            {/* Left Section: Kanban Board columns (expands to 12 cols when right panel collapsed) */}
            <div className={`flex flex-col gap-4 overflow-hidden h-full transition-all duration-300 ${
              isRightPanelCollapsed ? 'col-span-12' : 'col-span-12 xl:col-span-8'
            }`}>

              {/* FILTER BAR: Team Member Filter (P1) & Strategic Link Filter (P2) */}
              {(() => {
                const currentBoard = boards.find(b => b.id === selectedBoardId);
                const currentBoardMembers = getBoardMembers(currentBoard);

                return (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-3 shadow-2xs flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 font-mono flex items-center gap-1">
                        <Users size={12} className="text-indigo-600" /> Team (P1):
                      </span>

                      {/* Team Member Dropdown Multiselect */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setIsMemberDropdownOpen(!isMemberDropdownOpen)}
                          className={`text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-2 border transition-all cursor-pointer ${
                            selectedMemberFilters.length > 0
                              ? 'bg-indigo-50 text-indigo-700 border-indigo-300 shadow-2xs'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <Users size={13} className={selectedMemberFilters.length > 0 ? 'text-indigo-600' : 'text-slate-500'} />
                          <span>
                            {selectedMemberFilters.length === 0
                              ? 'Svi članovi tima'
                              : `${selectedMemberFilters.length} ${selectedMemberFilters.length === 1 ? 'izabran član' : 'izabrana člana'} (${
                                  currentBoardMembers
                                    .filter((m: any) => selectedMemberFilters.includes(m.id))
                                    .map((m: any) => m.name.split(' ')[0])
                                    .join(', ')
                                })`}
                          </span>
                          <ChevronDown size={13} className={`transition-transform duration-200 ${isMemberDropdownOpen ? 'rotate-180' : ''}`} />
                        </button>

                        {/* Dropdown Menu */}
                        {isMemberDropdownOpen && (
                          <>
                            <div
                              className="fixed inset-0 z-20"
                              onClick={() => setIsMemberDropdownOpen(false)}
                            />
                            <div className="absolute left-0 mt-1.5 w-64 bg-white rounded-2xl border border-slate-200 shadow-xl z-30 p-2 space-y-1.5">
                              <div className="flex items-center justify-between px-2 py-1 border-b border-slate-100">
                                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider font-mono">Filtriraj Članove Tima</span>
                                {selectedMemberFilters.length > 0 && (
                                  <button
                                    onClick={() => setSelectedMemberFilters([])}
                                    className="text-[10px] font-bold text-rose-600 hover:text-rose-800 transition-colors cursor-pointer"
                                  >
                                    Resetuj
                                  </button>
                                )}
                              </div>

                              {/* Members Checkbox List */}
                              <div className="max-h-60 overflow-y-auto space-y-0.5 py-0.5">
                                {currentBoardMembers.map((m: any) => {
                                  const isChecked = selectedMemberFilters.includes(m.id);
                                  const memberCards = cards.filter(c => c.responsibleId === m.id || c.accountableId === m.id || c.consultedIds?.includes(m.id) || c.informedIds?.includes(m.id));
                                  const totalSP = memberCards.reduce((s, c) => s + (c.storyPoints || 0), 0);

                                  return (
                                    <div
                                      key={m.id}
                                      onClick={() => {
                                        if (isChecked) {
                                          setSelectedMemberFilters(selectedMemberFilters.filter(id => id !== m.id));
                                        } else {
                                          setSelectedMemberFilters([...selectedMemberFilters, m.id]);
                                        }
                                      }}
                                      className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all ${
                                        isChecked ? 'bg-indigo-50/80 text-indigo-950 font-medium border border-indigo-100' : 'hover:bg-slate-50 text-slate-700'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2">
                                        <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                                          isChecked ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 bg-white'
                                        }`}>
                                          {isChecked && <Check size={11} strokeWidth={3} />}
                                        </div>
                                        <span className={`w-5 h-5 rounded-full ${m.color || 'bg-indigo-500'} text-[8px] font-extrabold text-white flex items-center justify-center shrink-0`}>
                                          {m.initials || m.name.substring(0, 2).toUpperCase()}
                                        </span>
                                        <div className="flex flex-col">
                                          <span className="text-xs font-bold leading-tight">{m.name}</span>
                                          <span className="text-[9px] text-slate-400 font-normal">{m.role}</span>
                                        </div>
                                      </div>
                                      <span className="text-[9px] font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md">
                                        {totalSP} SP
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>

                              {/* Footer Actions */}
                              <div className="pt-1.5 border-t border-slate-100 flex justify-between items-center px-1">
                                <button
                                  onClick={() => setSelectedMemberFilters(currentBoardMembers.map((m: any) => m.id))}
                                  className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold cursor-pointer"
                                >
                                  Izaberi sve
                                </button>
                                <button
                                  onClick={() => setIsMemberDropdownOpen(false)}
                                  className="text-[10px] bg-indigo-600 text-white font-bold px-2.5 py-1 rounded-lg hover:bg-indigo-700 transition-all cursor-pointer"
                                >
                                  Gotovo
                                </button>
                              </div>
                            </div>
                          </>
                        )}
                      </div>

                      {/* Removable member badges when filtered */}
                      {selectedMemberFilters.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {currentBoardMembers
                            .filter((m: any) => selectedMemberFilters.includes(m.id))
                            .map((m: any) => (
                              <span
                                key={m.id}
                                className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-indigo-100 text-indigo-800 border border-indigo-200 flex items-center gap-1"
                              >
                                <span>{m.name.split(' ')[0]}</span>
                                <button
                                  onClick={() => setSelectedMemberFilters(selectedMemberFilters.filter(id => id !== m.id))}
                                  className="hover:text-rose-600 cursor-pointer"
                                >
                                  <X size={10} />
                                </button>
                              </span>
                            ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Strategic Link Filters (P2) */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {/* Sprint Filter */}
                        <select
                          value={selectedSprintFilter}
                          onChange={(e) => setSelectedSprintFilter(e.target.value)}
                          className={`text-xs font-semibold rounded-xl px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer border transition-all ${
                            selectedSprintFilter !== 'all'
                              ? 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-700'
                              : 'text-slate-700 bg-slate-50 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <option value="all">Svi Sprintovi (All Sprints)</option>
                          {(() => {
                            const uniqueSprints = Array.from(
                              new Set(cards.map(c => getCardSprint(c)).filter(s => s && s !== 'NO SPRINT'))
                            ).sort();
                            return uniqueSprints.map(s => (
                              <option key={s} value={s}>⚡ Sprint: {s}</option>
                            ));
                          })()}
                          <option value="NO SPRINT">Bez Sprinta (No Sprint)</option>
                        </select>

                        {/* Epic Filter */}
                        <select
                          value={selectedEpicFilter}
                          onChange={(e) => setSelectedEpicFilter(e.target.value)}
                          className={`text-xs font-semibold rounded-xl px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer border transition-all ${
                            selectedEpicFilter !== 'all'
                              ? 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-700'
                              : 'text-slate-700 bg-slate-50 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <option value="all">Svi Epici (All Epics)</option>
                          {(() => {
                            const uniqueEpics = Array.from(
                              new Set(cards.map(c => getCardEpic(c)).filter(e => e && e !== 'GENERAL'))
                            ).sort();
                            return uniqueEpics.map(e => (
                              <option key={e} value={e}>🎯 Epic: {e}</option>
                            ));
                          })()}
                          <option value="GENERAL">Opšti (General)</option>
                        </select>

                        {/* Phase Filter */}
                        <select
                          value={selectedPhaseFilter}
                          onChange={(e) => setSelectedPhaseFilter(e.target.value)}
                          className={`text-xs font-semibold rounded-xl px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer border transition-all ${
                            selectedPhaseFilter !== 'all'
                              ? 'bg-indigo-50 text-indigo-900 border-indigo-300 dark:bg-indigo-950/40 dark:text-indigo-200 dark:border-indigo-700'
                              : 'text-slate-700 bg-slate-50 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <option value="all">Sve Faze (All Phases)</option>
                          <option value="p1">Faza 1: Discovery</option>
                          <option value="p2">Faza 2: MVP Dev</option>
                          <option value="p3">Faza 3: Integrations</option>
                          <option value="p4">Faza 4: QA & Launch</option>
                        </select>

                        {/* Stream Filter */}
                        <select
                          value={selectedStreamFilter}
                          onChange={(e) => setSelectedStreamFilter(e.target.value)}
                          className={`text-xs font-semibold rounded-xl px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer border transition-all ${
                            selectedStreamFilter !== 'all'
                              ? 'bg-indigo-50 text-indigo-900 border-indigo-300 dark:bg-indigo-950/40 dark:text-indigo-200 dark:border-indigo-700'
                              : 'text-slate-700 bg-slate-50 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <option value="all">Svi Workstream-ovi (All Streams)</option>
                          <option value="Design">🎨 Design & UX</option>
                          <option value="Backend">⚙️ Backend & DB</option>
                          <option value="Frontend">💻 Frontend Dev</option>
                          <option value="DevOps">🚀 DevOps & Cloud</option>
                        </select>
                      </div>

                      {(selectedMemberFilters.length > 0 || selectedPhaseFilter !== 'all' || selectedStreamFilter !== 'all' || selectedEpicFilter !== 'all' || selectedSprintFilter !== 'all') && (
                        <button
                          onClick={() => {
                            setSelectedMemberFilters([]);
                            setSelectedPhaseFilter('all');
                            setSelectedStreamFilter('all');
                            setSelectedEpicFilter('all');
                            setSelectedSprintFilter('all');
                          }}
                          className="text-[10px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl px-2 py-1 transition-all cursor-pointer flex items-center gap-1"
                        >
                          <X size={10} />
                          Reset Filter
                        </button>
                      )}

                      <button
                        onClick={() => setIsWorkloadModalOpen(true)}
                        className="text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 rounded-xl px-3 py-1 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs shrink-0"
                        title="Open full team workload analysis"
                      >
                        <BarChart3 size={13} className="text-indigo-600" />
                        <span className="hidden sm:inline">Workload Matrix</span>
                      </button>

                      <button
                        onClick={() => setActiveTab('table')}
                        className="text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl px-3 py-1 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs shrink-0"
                        title="Prebaci na tabelarni prikaz zadataka"
                      >
                        <List size={13} className="text-indigo-600" />
                        <span className="hidden sm:inline">Tabela / Grid</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Columns Scrollable wrapper */}
              <div className="flex-1 overflow-x-auto flex gap-4 items-start pb-4 pr-1">
            {loading ? (
              <div className="flex-1 flex flex-col items-center justify-center h-64 text-slate-400 gap-3">
                <RefreshCw size={24} className="animate-spin text-indigo-500" />
                <span className="text-sm font-medium font-display">Loading Kanban board...</span>
              </div>
            ) : (
              <>
                {/* Render Columns */}
                {(() => {
                  const currentBoard = boards.find(b => b.id === selectedBoardId);
                  const currentBoardMembers = getBoardMembers(currentBoard);

                  return columns.map((col) => (
                    <Column
                      key={col.id}
                      column={col}
                      cards={getFilteredCardsForColumn(col.id)}
                      onAddCard={handleAddCard}
                      onRenameColumn={handleRenameColumn}
                      onDeleteColumn={handleDeleteColumn}
                      onMoveCard={handleMoveCard}
                      onOpenCardDetails={setActiveCard}
                      members={currentBoardMembers}
                    />
                  ));
                })()}

                {/* Create New Column Trigger */}
                {selectedBoardId && (
                  <div className="w-72 shrink-0">
                    {isCreatingCol ? (
                      <form onSubmit={handleCreateColumn} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
                        <input
                          type="text"
                          value={newColName}
                          onChange={(e) => setNewColName(e.target.value)}
                          placeholder="New column name..."
                          className="w-full text-xs text-slate-700 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                          autoFocus
                        />
                        <div className="flex gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => setIsCreatingCol(false)}
                            className="text-xs font-semibold px-3 py-1.5 text-slate-500 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="text-xs font-semibold px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors shadow-sm cursor-pointer"
                          >
                            Add Column
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        onClick={() => setIsCreatingCol(true)}
                        className="w-full text-xs font-bold text-slate-500 hover:text-indigo-600 flex items-center justify-center gap-1.5 py-4 bg-slate-200/40 hover:bg-indigo-50/50 border border-dashed border-slate-300 rounded-2xl transition-all cursor-pointer hover:border-indigo-200"
                      >
                        <Plus size={16} />
                        Add Column
                      </button>
                    )}
                  </div>
                )}

                {boards.length === 0 && (
                  <div className="flex-1 flex flex-col items-center justify-center py-16 text-slate-400 gap-2">
                    <AlertCircle size={24} className="text-slate-400" />
                    <span className="text-sm font-medium">No boards created. Click "New Board" button above to get started.</span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Right Section: Bento Widgets Panel (Collapsed or Expanded) */}
        {isRightPanelCollapsed ? (
          /* COLLAPSED FLOATING STUB TAB ON RIGHT EDGE */
          <button
            onClick={() => setIsRightPanelCollapsed(false)}
            className="fixed right-4 top-1/2 -translate-y-1/2 z-30 bg-indigo-950 hover:bg-indigo-900 text-white p-2.5 rounded-l-2xl shadow-2xl border border-r-0 border-indigo-700/60 flex items-center gap-2 cursor-pointer transition-all hover:scale-105 group"
            title="Expand SmartPM Assistant"
          >
            <div className="w-7 h-7 rounded-full bg-indigo-600 flex items-center justify-center shadow-md">
              <Sparkles size={14} className="text-white animate-pulse" />
            </div>
            <span className="text-xs font-bold font-display tracking-tight text-indigo-100 group-hover:text-white hidden sm:inline">
              SmartPM Assistant
            </span>
            <ChevronLeft size={16} className="text-indigo-300 group-hover:text-white" />
          </button>
        ) : (
          /* EXPANDED RIGHT BENTO PANEL (4 cols wide) */
          <div className="hidden xl:flex col-span-4 flex-col gap-5 overflow-hidden h-full transition-all duration-300">
            
            {/* BENTO CARD 1: SmartPM Assistant widget (Navy / Indigo card) */}
            <div className="flex-1 bg-indigo-950 rounded-2xl p-4 sm:p-5 text-white flex flex-col shadow-xl relative overflow-hidden min-h-0">
              {/* Blurred background decoration like in design */}
              <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
              
              <div className="relative z-10 flex flex-col h-full justify-between gap-3 overflow-y-auto pr-0.5 min-h-0">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-900/50 shrink-0">
                        <Sparkles size={14} className="text-white animate-pulse" />
                      </div>
                      <h3 className="font-bold text-xs sm:text-sm font-display tracking-tight text-white">SmartPM Assistant</h3>
                    </div>
                    
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] uppercase font-mono font-bold tracking-widest px-2 py-0.5 rounded bg-white/10 border border-white/10 text-indigo-200 shrink-0">
                        AI Active
                      </span>
                      <button
                        onClick={() => setIsRightPanelCollapsed(true)}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-indigo-200 hover:text-white transition-all cursor-pointer"
                        title="Minimize to right"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Content body */}
                  <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 sm:p-3.5 border border-white/15">
                    <p className="text-[11px] text-indigo-100 font-semibold mb-1.5">
                      {cards.length > 0 
                        ? 'Suggested subtasks for active task:' 
                        : 'Welcome to SmartPM'
                      }
                    </p>
                    
                    {cards.length > 0 ? (
                      <div className="space-y-1 text-[11px] text-indigo-100/95 font-medium leading-relaxed">
                        <p className="font-bold text-white mb-1 truncate">"{cards[0]?.title}"</p>
                        <ul className="space-y-1 text-indigo-200/90 text-[10px]">
                          <li>• Configure and test integration endpoint</li>
                          <li>• Prepare database for deployment</li>
                          <li>• Define callback routes and security payload</li>
                          <li>• Create frontend sanity check</li>
                        </ul>
                      </div>
                    ) : (
                      <div className="space-y-1.5 text-[11px] text-indigo-100/90 leading-relaxed">
                        <p>You haven't added any cards to this board yet.</p>
                        <p className="text-[10px] text-indigo-300">Add a column and create your first cards so AI can provide smart suggestions and subtask breakdowns.</p>
                      </div>
                    )}

                    <div className="mt-2.5 pt-2.5 border-t border-white/10 flex justify-between items-center">
                      <span className="text-[9px] text-indigo-300 italic font-mono uppercase tracking-widest">
                        JSON MODE: Active
                      </span>
                      <button
                        onClick={handleGenerateSummary}
                        disabled={isReportLoading || columns.length === 0}
                        className="bg-white hover:bg-slate-100 disabled:bg-slate-400 text-indigo-950 font-bold px-3 py-1 rounded-lg text-[10px] shadow-md transition-all active:scale-95 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {isReportLoading ? 'Generating...' : 'APPLY'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Status Section */}
                <div className="bg-indigo-900/50 border border-white/15 rounded-xl p-3 sm:p-3.5 shrink-0 shadow-xs">
                  <p className="text-[10px] font-extrabold text-indigo-300 uppercase tracking-wider mb-1">Project Status</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl sm:text-2xl font-bold font-display text-white">
                      {(() => {
                        const total = cards.length;
                        if (total === 0) return '0%';
                        const doneCol = columns[columns.length - 1];
                        if (!doneCol) return '0%';
                        const doneCount = cards.filter(c => c.columnId === doneCol.id).length;
                        return `${Math.round((doneCount / total) * 100)}%`;
                      })()}
                    </span>
                    <span className="text-[10px] text-indigo-200 font-medium">
                      {(() => {
                        const total = cards.length;
                        if (total === 0) return 'Phase 1 completed';
                        const doneCol = columns[columns.length - 1];
                        if (!doneCol) return 'Phase 1 completed';
                        const doneCount = cards.filter(c => c.columnId === doneCol.id).length;
                        return `${doneCount} of ${total} tasks completed`;
                      })()}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-indigo-950/80 rounded-full mt-2 overflow-hidden p-0.5 border border-white/10">
                    <div 
                      className="h-full bg-emerald-400 rounded-full transition-all duration-500 shadow-xs" 
                      style={{ 
                        width: `${(() => {
                          const total = cards.length;
                          if (total === 0) return 0;
                          const doneCol = columns[columns.length - 1];
                          if (!doneCol) return 0;
                          const doneCount = cards.filter(c => c.columnId === doneCol.id).length;
                          return Math.round((doneCount / total) * 100);
                        })()}%` 
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            {/* BENTO CARD 2: Stats & Diagnostics (White Grid card) */}
            <div className="h-40 bg-white rounded-2xl border border-slate-200/80 p-4 grid grid-cols-2 gap-3 shadow-sm">
              {/* Left Box: Burn Rate simulation */}
              <div className="flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display block mb-1">
                    Burn Rate
                  </span>
                  <p className="text-xl font-bold text-slate-800 font-display leading-none">
                    {cards.length > 0 ? (cards.length * 0.4).toFixed(1) : "1.2"}{" "}
                    <span className="text-[10px] font-normal text-slate-400 font-sans block mt-1">SP/day</span>
                  </p>
                </div>
                
                {/* Vertical spark mini-bars */}
                <div className="h-12 flex items-end gap-1 px-1">
                  <div className="w-3.5 h-4 bg-slate-100 rounded-t transition-all"></div>
                  <div className="w-3.5 h-6 bg-slate-100 rounded-t transition-all"></div>
                  <div className="w-3.5 h-10 bg-indigo-400 rounded-t transition-all"></div>
                  <div className="w-3.5 h-8 bg-indigo-500 rounded-t transition-all"></div>
                  <div className="w-3.5 h-12 bg-indigo-600 rounded-t transition-all animate-pulse"></div>
                </div>
              </div>

              {/* Right Box: Critical Bottlenecks */}
              <div className="flex flex-col justify-between border-l border-slate-100 pl-3">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display block mb-1">
                    Critical Bottlenecks
                  </span>
                  
                  {/* Dynamically calculated bottleneck */}
                  {(() => {
                    if (columns.length === 0 || cards.length === 0) {
                      return (
                        <div className="flex flex-col gap-1 mt-1.5">
                          <div className="flex items-center gap-1.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                            <span className="text-[10px] font-semibold text-slate-500">No bottlenecks</span>
                          </div>
                        </div>
                      );
                    }
                    
                    // Compute bottleneck (column with most cards that is not the last one)
                    const nonDoneCols = columns.length > 1 ? columns.slice(0, -1) : columns;
                    let maxCards = -1;
                    let bottleneckCol = null;
                    
                    nonDoneCols.forEach(col => {
                      const count = cards.filter(c => c.columnId === col.id).length;
                      if (count > maxCards) {
                        maxCards = count;
                        bottleneckCol = col;
                      }
                    });
                    
                    if (!bottleneckCol || maxCards === 0) {
                      return (
                        <div className="flex flex-col gap-1 mt-1.5">
                          <div className="flex items-center gap-1.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                            <span className="text-[10px] font-semibold text-slate-500">No congestion</span>
                          </div>
                        </div>
                      );
                    }
                    
                    return (
                      <div className="flex flex-col gap-1 mt-1">
                        <div className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></div>
                          <span className="text-[10px] font-bold text-slate-700 truncate max-w-[100px]">
                            {bottleneckCol.name}
                          </span>
                        </div>
                        <p className="text-[9px] text-slate-400 font-medium">
                          Holding: <span className="text-rose-600 font-bold">{maxCards}</span> tasks
                        </p>
                      </div>
                    );
                  })()}
                </div>

                <div className="bg-rose-50 text-rose-700 p-1 py-1 px-2 rounded-lg text-[9px] font-bold flex items-center gap-1 mt-1">
                  <div className="w-1.5 h-1.5 bg-rose-600 rounded-full"></div>
                  2 High Priority Alerts
                </div>
              </div>
            </div>

          </div>
        )}
          </>
        )}
      </main>

      {/* FOOTER */}
      <footer className="h-8 bg-slate-100 border-t border-slate-200 px-6 flex items-center justify-between shrink-0 text-[10px] font-medium text-slate-500 uppercase tracking-widest font-mono">
        <div>
          Connected to: <span className="text-indigo-600 font-semibold">SQLite + REST API (Local)</span>
        </div>
        <div className="flex gap-4">
          <span>Latency: 24ms</span>
          <span>Next AI Backup: 14:00h</span>
        </div>
      </footer>

      {/* Error messages overlay */}
      {reportError && (
        <div className="absolute bottom-6 right-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-sm shadow-xl flex items-start gap-2 max-w-md animate-glow z-45">
          <AlertCircle size={18} className="shrink-0 mt-0.5 text-rose-600" />
          <div>
            <span className="font-bold font-display block">An Error Occurred</span>
            <p className="text-slate-600 text-xs mt-1 leading-relaxed">{reportError}</p>
            <button onClick={() => setReportError(null)} className="text-xs font-semibold text-rose-700 mt-2 hover:underline cursor-pointer">Close</button>
          </div>
        </div>
      )}

      {/* Card Details Modal (Overlay) */}
      <AnimatePresence>
        {activeCard && (() => {
          const currentBoard = boards.find(b => b.id === selectedBoardId);
          const currentBoardMembers = getBoardMembers(currentBoard);
          const projectBoards = boards.filter(b => b.projectId === (selectedProjectId || 'p1'));

          return (
            <CardModal
              card={activeCard}
              columnName={columns.find((c) => c.id === activeCard.columnId)?.name || ''}
              onClose={() => {
                setActiveCard(null);
                if (selectedBoardId) fetchBoardDetails(selectedBoardId, false); // Refresh subtasks/badges count silently on close
              }}
              onUpdateCard={handleUpdateCard}
              onDeleteCard={handleDeleteCard}
              triggerConfirm={triggerConfirmation}
              members={currentBoardMembers}
              projectBoards={projectBoards}
              currentBoardId={selectedBoardId || ''}
              onMoveCardToBoard={handleMoveCardToBoard}
            />
          );
        })()}
      </AnimatePresence>

      {/* Global Confirmation Modal (Overlay) */}
      <AnimatePresence>
        {confirmState && confirmState.isOpen && (
          <ConfirmationModal
            isOpen={confirmState.isOpen}
            title={confirmState.title}
            message={confirmState.message}
            confirmText={confirmState.confirmText}
            cancelText={confirmState.cancelText}
            isDestructive={confirmState.isDestructive}
            onConfirm={confirmState.onConfirm}
            onCancel={() => setConfirmState(null)}
          />
        )}
      </AnimatePresence>

      {/* Board Summary Report Modal (Overlay) */}
      <AnimatePresence>
        {boardReport && (
          <BoardSummaryModal
            report={boardReport}
            onClose={() => setBoardReport(null)}
          />
        )}
      </AnimatePresence>

      {/* Notifications Slide-over Log Panel (Overlay) */}
      <AnimatePresence>
        {isNotificationsOpen && (
          <NotificationPanel
            boardId={selectedBoardId}
            isOpen={isNotificationsOpen}
            onClose={() => setIsNotificationsOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Bulk Import Modal (Overlay) */}
      <AnimatePresence>
        {isImportModalOpen && (
          <div id="import-modal" className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ duration: 0.15 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                    <Layers size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 font-display">Bulk Task Import</h3>
                    <p className="text-[10px] text-slate-400 font-medium">Import planned tasks directly into a target column</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleBulkImport} className="p-6 space-y-4 flex-1">
                {/* Select target column */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 font-display">Target Column</label>
                  <select
                    value={importTargetColumnId}
                    onChange={(e) => setImportTargetColumnId(e.target.value)}
                    className="w-full text-xs text-slate-600 border border-slate-200 rounded-xl p-3 bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                    required
                  >
                    {columns.map((col) => (
                      <option key={col.id} value={col.id}>
                        {col.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Raw tasks text area */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-700 font-display">Planning Text / Task List</label>
                    <span className="text-[9px] text-slate-400 font-mono font-medium">Enter items</span>
                  </div>
                  <textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    rows={8}
                    className="w-full text-xs text-slate-600 border border-slate-200 rounded-xl p-3.5 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none resize-none bg-slate-50/40 hover:bg-white transition-colors"
                    placeholder={`Enter tasks. Example:\n- Build Google login button on login screen and configure OAuth routes\n- Design database schema for comments and enable disk persistence\n- Implement bento grid layout for stats and burn rate`}
                    required
                  />
                  {detectedJsonInfo && (
                    <div className="p-3 bg-emerald-50/90 border border-emerald-200/80 rounded-xl text-emerald-900 text-xs flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                        <div>
                          <p className="font-bold text-emerald-950 font-display">Structured JSON Detected</p>
                          <p className="text-[11px] text-emerald-700 font-medium">
                            Recognized <strong>{detectedJsonInfo.label}</strong>. Full RACI, Acceptance Criteria, Process Steps, and metadata will be parsed with 100% precision.
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md border border-emerald-200 shrink-0">
                        Native JSON Engine
                      </span>
                    </div>
                  )}
                </div>

                {/* AI Parsing Option */}
                <div className="p-3.5 bg-indigo-50/50 border border-indigo-100/60 rounded-xl flex items-start gap-3">
                  <input
                    id="import-ai-toggle"
                    type="checkbox"
                    checked={importUseAi}
                    onChange={(e) => setImportUseAi(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 border-slate-300 rounded-sm focus:ring-indigo-500 mt-0.5 cursor-pointer"
                  />
                  <label htmlFor="import-ai-toggle" className="select-none cursor-pointer">
                    <span className="text-xs font-bold text-indigo-900 block font-display flex items-center gap-1">
                      <Sparkles size={12} className="text-indigo-600 animate-pulse" />
                      Use Smart PM Import (AI Mode)
                    </span>
                    <span className="text-[10px] text-indigo-700/80 mt-0.5 block leading-relaxed">
                      AI will automatically extract tasks, format clear titles, generate technical descriptions, Story Points, difficulty levels, and recommended tags. If disabled, tasks will be imported line-by-line as basic cards.
                    </span>
                  </label>
                </div>

                {/* Error Box */}
                {importError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start gap-1.5">
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                    <span>{importError}</span>
                  </div>
                )}

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-slate-100 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsImportModalOpen(false)}
                    className="text-xs font-semibold px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isImportLoading || !importText.trim()}
                    className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold py-2.5 px-5 rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-indigo-100 disabled:shadow-none transition-all disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isImportLoading ? (
                      <>
                        <RefreshCw size={13} className="animate-spin" />
                        Importing and parsing tasks...
                      </>
                    ) : (
                      <>
                        {importUseAi ? <Sparkles size={13} /> : <Layers size={13} />}
                        Start Bulk Import
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {isEditingStrategic && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ duration: 0.15 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full flex flex-col max-h-[90vh] overflow-hidden"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                    <Sliders size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 font-display">Strategic Plan Settings</h3>
                    <p className="text-[10px] text-slate-400 font-medium">Edit project scope, phases, and key milestones</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingStrategic(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Form Body - scrollable */}
              <div className="p-6 space-y-6 overflow-y-auto flex-1 text-left">
                {/* Sponsor, Budget, and Description Section */}
                <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 space-y-4">
                  <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-display border-b border-slate-100 pb-2">
                    Project Metadata & Scope
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 font-display">Project Sponsor</label>
                      <input
                        type="text"
                        value={editSponsor}
                        onChange={(e) => setEditSponsor(e.target.value)}
                        placeholder="e.g., AI Studio Executive"
                        className="w-full text-xs text-slate-600 border border-slate-200 rounded-xl p-2.5 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none bg-white"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 font-display">Total Budget</label>
                      <input
                        type="text"
                        value={editBudget}
                        onChange={(e) => setEditBudget(e.target.value)}
                        placeholder="e.g., 140 MD (Man-Days)"
                        className="w-full text-xs text-slate-600 border border-slate-200 rounded-xl p-2.5 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none bg-white"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 font-display">Project Description & Scope</label>
                    <textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      rows={3}
                      placeholder="Enter short description of goals and scope for this project..."
                      className="w-full text-xs text-slate-600 border border-slate-200 rounded-xl p-2.5 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none bg-white resize-none"
                    />
                  </div>
                </div>

                {/* Phases Section */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-display">
                      Strategic Phases ({editPhases.length})
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        const newPhase = {
                          id: 'p_' + Math.random().toString(36).substring(2, 9),
                          name: 'Phase ' + (editPhases.length + 1) + ': New Phase',
                          shortName: 'New Phase',
                          status: 'planned',
                          timeline: '01.01. - 31.12.2026',
                          progress: 0,
                          description: 'Enter description of objectives for this work phase...',
                          milestones: [],
                          streamsInvolved: []
                        };
                        setEditPhases([...editPhases, newPhase]);
                      }}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all cursor-pointer border border-indigo-100/50"
                    >
                      <Plus size={14} />
                      Add new phase
                    </button>
                  </div>

                  {editPhases.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                      No phases defined. Click the button above to add the first phase.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {editPhases.map((phase, pIdx) => (
                        <div key={phase.id} className="border border-slate-200/80 rounded-2xl p-4 space-y-4 bg-white shadow-xs relative">
                          {/* Close button top right */}
                          <button
                            type="button"
                            onClick={() => {
                              const phase = editPhases[pIdx];
                              triggerConfirmation({
                                title: 'Remove Phase',
                                message: `Are you sure you want to remove strategic phase "${phase.name || phase.shortName || ''}"?`,
                                confirmText: 'Remove Phase',
                                isDestructive: true,
                                onConfirm: () => {
                                  setEditPhases(editPhases.filter((_, idx) => idx !== pIdx));
                                }
                              });
                            }}
                            className="absolute right-3 top-3 p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                            title="Remove this phase"
                          >
                            <Trash2 size={14} />
                          </button>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">Full Phase Name</label>
                              <input
                                type="text"
                                value={phase.name}
                                onChange={(e) => {
                                  const updated = [...editPhases];
                                  updated[pIdx].name = e.target.value;
                                  setEditPhases(updated);
                                }}
                                className="w-full text-xs text-slate-700 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">Short Name (for timeline)</label>
                              <input
                                type="text"
                                value={phase.shortName}
                                onChange={(e) => {
                                  const updated = [...editPhases];
                                  updated[pIdx].shortName = e.target.value;
                                  setEditPhases(updated);
                                }}
                                className="w-full text-xs text-slate-700 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">Status</label>
                              <select
                                value={phase.status}
                                onChange={(e) => {
                                  const updated = [...editPhases];
                                  updated[pIdx].status = e.target.value;
                                  setEditPhases(updated);
                                }}
                                className="w-full text-xs text-slate-700 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 focus:outline-none bg-white cursor-pointer"
                              >
                                <option value="planned">Planned</option>
                                <option value="active">Active</option>
                                <option value="completed">Completed</option>
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">Timeline</label>
                              <input
                                type="text"
                                value={phase.timeline}
                                onChange={(e) => {
                                  const updated = [...editPhases];
                                  updated[pIdx].timeline = e.target.value;
                                  setEditPhases(updated);
                                }}
                                placeholder="e.g., 01.05. - 15.06.2026"
                                className="w-full text-xs text-slate-700 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <div className="flex justify-between items-center">
                                <label className="text-[10px] font-bold text-slate-500 uppercase">Progress (%)</label>
                                <span className="text-[10px] font-bold text-indigo-600">{phase.progress}%</span>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="100"
                                step="5"
                                value={phase.progress}
                                onChange={(e) => {
                                  const updated = [...editPhases];
                                  updated[pIdx].progress = parseInt(e.target.value);
                                  setEditPhases(updated);
                                }}
                                className="w-full mt-2 accent-indigo-600 cursor-pointer"
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Phase Objectives Description</label>
                            <textarea
                              value={phase.description}
                              onChange={(e) => {
                                const updated = [...editPhases];
                                updated[pIdx].description = e.target.value;
                                setEditPhases(updated);
                              }}
                              rows={2}
                              className="w-full text-xs text-slate-700 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 focus:outline-none resize-none"
                            />
                          </div>

                          {/* Workstreams checkboxes */}
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-500 uppercase block">Active Workstreams</label>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                              {['Design', 'Backend', 'Frontend', 'DevOps'].map(stream => {
                                const isChecked = phase.streamsInvolved?.includes(stream);
                                return (
                                  <label key={stream} className="flex items-center gap-1.5 select-none cursor-pointer text-xs font-medium text-slate-600">
                                    <input
                                      type="checkbox"
                                      checked={isChecked || false}
                                      onChange={(e) => {
                                        const updated = [...editPhases];
                                        const streams = updated[pIdx].streamsInvolved || [];
                                        if (e.target.checked) {
                                          updated[pIdx].streamsInvolved = [...streams, stream];
                                        } else {
                                          updated[pIdx].streamsInvolved = streams.filter((s: string) => s !== stream);
                                        }
                                        setEditPhases(updated);
                                      }}
                                      className="w-3.5 h-3.5 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
                                    />
                                    {stream}
                                  </label>
                                );
                              })}
                            </div>
                          </div>

                          {/* Milestones checklist builder */}
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase block">Key Milestones</label>
                            
                            {/* Existing Milestones List */}
                            {phase.milestones && phase.milestones.length > 0 && (
                              <div className="space-y-1.5 mb-2.5 max-h-36 overflow-y-auto pr-1">
                                {phase.milestones.map((m: any, mIdx: number) => (
                                  <div key={mIdx} className="flex items-center justify-between bg-slate-50/50 hover:bg-slate-50 p-2 rounded-lg border border-slate-100/60 group">
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={m.done}
                                        onChange={() => {
                                          const updated = [...editPhases];
                                          updated[pIdx].milestones[mIdx].done = !updated[pIdx].milestones[mIdx].done;
                                          
                                          // Auto-calculate progress based on checked milestones
                                          const checked = updated[pIdx].milestones.filter((ms: any) => ms.done).length;
                                          const total = updated[pIdx].milestones.length;
                                          updated[pIdx].progress = total > 0 ? Math.round((checked / total) * 100) : 0;
                                          
                                          setEditPhases(updated);
                                        }}
                                        className="w-3.5 h-3.5 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500 cursor-pointer"
                                      />
                                      <span className={`text-xs font-medium ${m.done ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                                        {m.name}
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = [...editPhases];
                                        updated[pIdx].milestones = updated[pIdx].milestones.filter((_: any, idx: number) => idx !== mIdx);
                                        
                                        const checked = updated[pIdx].milestones.filter((ms: any) => ms.done).length;
                                        const total = updated[pIdx].milestones.length;
                                        updated[pIdx].progress = total > 0 ? Math.round((checked / total) * 100) : 0;
                                        
                                        setEditPhases(updated);
                                      }}
                                      className="p-1 text-slate-400 hover:text-rose-600 transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                                      title="Delete milestone"
                                    >
                                      <X size={12} />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Add milestone inline input */}
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={newMilestoneTexts[pIdx] || ''}
                                onChange={(e) => setNewMilestoneTexts({ ...newMilestoneTexts, [pIdx]: e.target.value })}
                                placeholder="New milestone name..."
                                className="flex-1 text-xs text-slate-600 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    const text = newMilestoneTexts[pIdx];
                                    if (text && text.trim()) {
                                      const updated = [...editPhases];
                                      const currentMilestones = updated[pIdx].milestones || [];
                                      updated[pIdx].milestones = [...currentMilestones, { name: text.trim(), done: false }];
                                      
                                      // Recalculate progress
                                      const checked = updated[pIdx].milestones.filter((ms: any) => ms.done).length;
                                      const total = updated[pIdx].milestones.length;
                                      updated[pIdx].progress = total > 0 ? Math.round((checked / total) * 100) : 0;
                                      
                                      setEditPhases(updated);
                                      setNewMilestoneTexts({ ...newMilestoneTexts, [pIdx]: '' });
                                    }
                                  }
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const text = newMilestoneTexts[pIdx];
                                  if (text && text.trim()) {
                                    const updated = [...editPhases];
                                    const currentMilestones = updated[pIdx].milestones || [];
                                    updated[pIdx].milestones = [...currentMilestones, { name: text.trim(), done: false }];
                                    
                                    // Recalculate progress
                                    const checked = updated[pIdx].milestones.filter((ms: any) => ms.done).length;
                                    const total = updated[pIdx].milestones.length;
                                    updated[pIdx].progress = total > 0 ? Math.round((checked / total) * 100) : 0;
                                    
                                    setEditPhases(updated);
                                    setNewMilestoneTexts({ ...newMilestoneTexts, [pIdx]: '' });
                                  }
                                }}
                                className="px-3 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 text-xs font-bold rounded-lg transition-all border border-slate-200 hover:border-indigo-100 cursor-pointer"
                              >
                                Add
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Footer Buttons */}
              <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-2.5 bg-slate-50 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsEditingStrategic(false)}
                  className="text-xs font-semibold px-4 py-2 text-slate-500 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveStrategic}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 px-5 rounded-xl shadow-md shadow-indigo-100 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Check size={14} />
                  Save Strategy
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Team Members Management Modal */}
        {isEditingMembers && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden border border-slate-100"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                    <Users size={16} />
                  </div>
                  <div>
                    <h3 className="text-sm font-display font-extrabold text-slate-800 tracking-tight">
                      Team Member Management
                    </h3>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      Project: {activeBoard?.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingMembers(false)}
                  className="p-1.5 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-xl transition-all cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-5 flex-1 text-left">
                <div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Add or remove team members working on this project. Team members will be displayed in the top bar.
                  </p>
                </div>

                {/* Team members list */}
                <div className="space-y-2.5">
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Current Members ({editMembers.length})</h4>
                  {editMembers.length > 0 ? (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {editMembers.map((member, idx) => (
                        <div key={member.id || idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 hover:bg-slate-50/80 transition-all">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-full ${member.color || 'bg-indigo-600'} flex items-center justify-center text-[10px] text-white font-extrabold`}>
                              {member.initials}
                            </div>
                            <div>
                              <h5 className="text-xs font-bold text-slate-700">{member.name}</h5>
                              <p className="text-[10px] text-slate-400 font-medium">{member.role}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              triggerConfirmation({
                                title: 'Remove Team Member',
                                message: `Are you sure you want to remove team member "${member.name}" from this project?`,
                                confirmText: 'Remove Member',
                                isDestructive: true,
                                onConfirm: () => {
                                  setEditMembers(editMembers.filter(m => m.id !== member.id));
                                }
                              });
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                            title="Remove Member"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      <Users size={24} className="text-slate-300 mx-auto mb-1.5" />
                      <p className="text-xs text-slate-400 font-medium italic">No team members defined.</p>
                    </div>
                  )}
                </div>

                {/* Add new member form */}
                <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100/80 space-y-3.5">
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Add New Member</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Full Name</label>
                      <input
                        type="text"
                        value={newMemberName}
                        onChange={(e) => setNewMemberName(e.target.value)}
                        placeholder="e.g., Slavisa G."
                        className="w-full text-xs text-slate-700 border border-slate-200 bg-white rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Role / Position</label>
                      <input
                        type="text"
                        value={newMemberRole}
                        onChange={(e) => setNewMemberRole(e.target.value)}
                        placeholder="e.g., UI/UX Designer"
                        className="w-full text-xs text-slate-700 border border-slate-200 bg-white rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newMemberName.trim()) return;
                      const name = newMemberName.trim();
                      const role = newMemberRole.trim() || 'Team Member';
                      const initials = name
                        .split(/\s+/)
                        .map(w => w[0]?.toUpperCase())
                        .slice(0, 2)
                        .join('') || '??';
                      const colors = ['bg-indigo-600', 'bg-emerald-500', 'bg-amber-500', 'bg-blue-500', 'bg-rose-500', 'bg-violet-600', 'bg-cyan-500', 'bg-teal-500'];
                      const color = colors[Math.floor(Math.random() * colors.length)];
                      const newMember = {
                        id: `m_${Math.random().toString(36).substring(2, 9)}`,
                        name,
                        role,
                        initials,
                        color
                      };
                      setEditMembers([...editMembers, newMember]);
                      setNewMemberName('');
                      setNewMemberRole('');
                    }}
                    className="w-full bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold py-2 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1"
                  >
                    <Plus size={14} />
                    Add to List
                  </button>
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-2.5 bg-slate-50 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsEditingMembers(false)}
                  className="text-xs font-semibold px-4 py-2 text-slate-500 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveMembers}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 px-5 rounded-xl shadow-md shadow-indigo-100 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Check size={14} />
                  Save Members
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Workload & Team Member Distribution Modal (P1) */}
      <AnimatePresence>
        {isWorkloadModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                    <UserCheck size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 font-display">Opterećenje i Pregled po Članovima Tima (P1)</h3>
                    <p className="text-[11px] text-slate-400 font-medium">Analiza raspodele zadataka, Story Points-a i RACI uloga u timu</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsWorkloadModalOpen(false)}
                  className="w-7 h-7 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-all cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto space-y-6">
                {/* Team Members List */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {((boards.find(b => b.id === selectedBoardId)?.members && boards.find(b => b.id === selectedBoardId)!.members!.length > 0)
                    ? boards.find(b => b.id === selectedBoardId)!.members!
                    : getBoardStrategicData(boards.find(b => b.id === selectedBoardId)).members
                  ).map((m: any) => {
                    const rCards = cards.filter(c => c.responsibleId === m.id);
                    const aCards = cards.filter(c => c.accountableId === m.id);
                    const cCards = cards.filter(c => c.consultedIds?.includes(m.id));
                    const iCards = cards.filter(c => c.informedIds?.includes(m.id));

                    const totalAssignedCards = cards.filter(c => c.responsibleId === m.id || c.accountableId === m.id || c.consultedIds?.includes(m.id) || c.informedIds?.includes(m.id));
                    const totalSP = totalAssignedCards.reduce((s, c) => s + (c.storyPoints || 0), 0);

                    return (
                      <div
                        key={m.id}
                        className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/80 hover:border-indigo-200 hover:bg-slate-50 transition-all space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-9 h-9 rounded-full ${m.color || 'bg-indigo-600'} text-white flex items-center justify-center font-bold text-xs shadow-2xs`}>
                              {m.initials || m.name.substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-slate-800">{m.name}</h4>
                              <p className="text-[10px] text-slate-400 font-medium">{m.role}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              setSelectedMemberFilters([m.id]);
                              setIsWorkloadModalOpen(false);
                            }}
                            className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-lg border border-indigo-200/60 transition-all cursor-pointer"
                          >
                            Filtriraj Board
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 bg-white p-2.5 rounded-lg border border-slate-100 text-[11px]">
                          <div>
                            <span className="text-slate-400 text-[9px] block uppercase font-bold">Ukupno SP</span>
                            <span className="font-extrabold text-indigo-600 font-mono text-xs">{totalSP} SP</span>
                          </div>
                          <div>
                            <span className="text-slate-400 text-[9px] block uppercase font-bold">Aktivni Zadaci</span>
                            <span className="font-extrabold text-slate-700 font-mono text-xs">{totalAssignedCards.length} kartica</span>
                          </div>
                        </div>

                        {/* RACI Role Breakdown */}
                        <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium pt-1">
                          <span className="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200/60 font-mono" title="Responsible (Izvršilac)">R: {rCards.length}</span>
                          <span className="bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200/60 font-mono" title="Accountable (Odgovoran)">A: {aCards.length}</span>
                          <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded border border-blue-200/60 font-mono" title="Consulted (Konsultovan)">C: {cCards.length}</span>
                          <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200 font-mono" title="Informed (Informisan)">I: {iCards.length}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                <button
                  onClick={() => setIsWorkloadModalOpen(false)}
                  className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold py-2 px-5 rounded-xl transition-all cursor-pointer"
                >
                  Zatvori
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Matrix Cell Breakdown Modal (P3) */}
      <AnimatePresence>
        {matrixCellModalData && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                    <LayoutGrid size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 font-display">
                      {matrixCellModalData.phaseName} × {matrixCellModalData.streamName}
                    </h3>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Prikaz svih kartica dodeljenih ovoj fazi i workstream-u ({matrixCellModalData.matchedCards.length} kartica)
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setMatrixCellModalData(null)}
                  className="w-7 h-7 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-all cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-3">
                {matrixCellModalData.matchedCards.length > 0 ? (
                  matrixCellModalData.matchedCards.map(c => {
                    const col = columns.find(cl => cl.id === c.columnId);
                    return (
                      <div
                        key={c.id}
                        onClick={() => {
                          setActiveCard(c);
                          setMatrixCellModalData(null);
                        }}
                        className="p-3.5 bg-slate-50 hover:bg-indigo-50/50 rounded-xl border border-slate-200/80 hover:border-indigo-200 transition-all cursor-pointer flex items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-800">{c.title}</span>
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-bold">
                              {c.storyPoints || 0} SP
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 line-clamp-1">{c.description || 'Nema opisa'}</p>
                          <div className="flex items-center gap-2 pt-1 text-[10px] text-slate-400">
                            <span>Status: <strong className="text-slate-700">{col?.title || 'Nepoznat'}</strong></span>
                            {c.priority && <span>• Prioritet: <strong className="text-slate-700">{c.priority}</strong></span>}
                          </div>
                        </div>
                        <div className="shrink-0 flex items-center gap-2">
                          <button className="text-[10px] font-bold text-indigo-600 bg-white border border-indigo-200 px-2.5 py-1 rounded-lg hover:bg-indigo-600 hover:text-white transition-all cursor-pointer">
                            Otvori
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-8 space-y-2">
                    <p className="text-xs font-semibold text-slate-400">Trenutno nema dodeljenih kartica u ovoj ćeliji matrice.</p>
                    <button
                      onClick={() => {
                        setSelectedPhaseFilter(matrixCellModalData.phaseId || 'all');
                        setSelectedStreamFilter(matrixCellModalData.streamName || 'all');
                        setMatrixCellModalData(null);
                      }}
                      className="text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl border border-indigo-200 transition-all cursor-pointer"
                    >
                      Postavi filter na tabli
                    </button>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-between items-center">
                <button
                  onClick={() => {
                    setSelectedPhaseFilter(matrixCellModalData.phaseId || 'all');
                    setSelectedStreamFilter(matrixCellModalData.streamName || 'all');
                    setMatrixCellModalData(null);
                  }}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
                >
                  Filtriraj celu tablu po ovoj ćeliji
                </button>
                <button
                  onClick={() => setMatrixCellModalData(null)}
                  className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold py-2 px-5 rounded-xl transition-all cursor-pointer"
                >
                  Zatvori
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Integrations & Webhook Automation Hub Simulator Modal */}
      <AnimatePresence>
        {isIntegrationsModalOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden"
            >
              {/* Header */}
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-900 text-white">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
                    <Webhook size={20} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white font-display flex items-center gap-2">
                      Integrations & Webhook Hub Simulator
                      <span className="text-[9px] font-mono font-bold bg-emerald-500 text-slate-950 px-2 py-0.5 rounded uppercase">
                        Live Simulation
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Simulacija GitHub/CI-CD webhook-ova, SpecDev sync-a i pravila automatizacije
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsIntegrationsModalOpen(false)}
                  className="w-7 h-7 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Tabs Bar */}
              <div className="flex border-b border-slate-200 bg-slate-50 px-6 gap-2">
                <button
                  onClick={() => setIntegrationsTab('webhooks')}
                  className={`py-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
                    integrationsTab === 'webhooks'
                      ? 'border-indigo-600 text-indigo-600 bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <GitPullRequest size={14} />
                  <span>GitHub Webhook Simulator</span>
                </button>
                <button
                  onClick={() => setIntegrationsTab('spec_sync')}
                  className={`py-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
                    integrationsTab === 'spec_sync'
                      ? 'border-indigo-600 text-indigo-600 bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Code2 size={14} />
                  <span>SpecDev Auto-Sync</span>
                </button>
                <button
                  onClick={() => setIntegrationsTab('rules')}
                  className={`py-3 px-4 text-xs font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
                    integrationsTab === 'rules'
                      ? 'border-indigo-600 text-indigo-600 bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Zap size={14} />
                  <span>Pravila Automatizacije ({Object.values(automationRules).filter(Boolean).length} Aktivna)</span>
                </button>
              </div>

              {/* Tab Contents */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                {integrationsTab === 'webhooks' && (
                  <div className="space-y-5">
                    <div className="bg-emerald-50 border border-emerald-200/80 p-3.5 rounded-xl text-xs text-emerald-900 flex items-start gap-2.5">
                      <Zap size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>P3 Real-time Event Trigger:</strong> Testirajte automatsku tranziciju statusa kartica na tabli pri spajanju Pull Request-a ili commit-a sa GitHub/GitLab repozitorijuma!
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Form */}
                      <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                            Izaberi Ciljanu Karticu
                          </label>
                          <select
                            value={webhookCardId}
                            onChange={(e) => setWebhookCardId(e.target.value)}
                            className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl p-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          >
                            <option value="">-- Izaberi karticu za webhook --</option>
                            {cards.map(c => (
                              <option key={c.id} value={c.id}>
                                [{c.storyPoints || 0} SP] {c.title}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                            Tip Događaja (Webhook Event)
                          </label>
                          <select
                            value={webhookEventType}
                            onChange={(e) => setWebhookEventType(e.target.value as any)}
                            className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl p-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          >
                            <option value="pull_request.closed">🔀 Pull Request Merged (Move to Review/Done)</option>
                            <option value="push">🚀 Commit Pushed (Add comment log)</option>
                            <option value="ci_build.success">✅ CI/CD Pipeline Passed</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                            Git Branch
                          </label>
                          <input
                            type="text"
                            value={webhookBranch}
                            onChange={(e) => setWebhookBranch(e.target.value)}
                            className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl p-2"
                            placeholder="feature/p3-integrations"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">
                            Poruka Commit-a
                          </label>
                          <input
                            type="text"
                            value={webhookCommitMessage}
                            onChange={(e) => setWebhookCommitMessage(e.target.value)}
                            className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl p-2"
                            placeholder="fix(p3): integrate webhooks"
                          />
                        </div>

                        <button
                          disabled={!webhookCardId || isWebhookTriggering}
                          onClick={async () => {
                            if (!webhookCardId) return;
                            setIsWebhookTriggering(true);
                            try {
                              const res = await fetch('/api/integrations/webhook', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  eventType: webhookEventType,
                                  cardId: webhookCardId,
                                  commitMessage: webhookCommitMessage,
                                  author: webhookAuthor,
                                  branch: webhookBranch
                                })
                              });
                              if (res.ok) {
                                const data = await res.json();
                                setWebhookLogs(prev => [
                                  {
                                    id: `log_${Date.now()}`,
                                    time: new Date().toLocaleTimeString(),
                                    msg: `✅ Webhook [${webhookEventType}] ok! Kartica "${data.card?.title}" prebačena u "${data.newColumnTitle}".`,
                                    type: 'success'
                                  },
                                  ...prev
                                ]);
                                fetchBoardDetails(selectedBoardId, false);
                              }
                            } catch (err) {
                              console.error(err);
                            } finally {
                              setIsWebhookTriggering(false);
                            }
                          }}
                          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
                        >
                          <Zap size={14} />
                          <span>{isWebhookTriggering ? 'Okidanje...' : 'Okini Webhook Događaj'}</span>
                        </button>
                      </div>

                      {/* Console Log */}
                      <div className="bg-slate-950 text-emerald-400 p-4 rounded-xl border border-slate-800 font-mono text-[11px] flex flex-col h-64 overflow-hidden">
                        <span className="text-[9px] text-slate-500 uppercase font-bold border-b border-slate-800 pb-1 mb-2 block">
                          P3 Execution Console Log
                        </span>
                        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                          {webhookLogs.length === 0 ? (
                            <span className="text-slate-600 italic block">Nema još zabeleženih događaja. Kliknite "Okini Webhook Događaj" iznad.</span>
                          ) : (
                            webhookLogs.map(l => (
                              <div key={l.id} className="leading-relaxed">
                                <span className="text-slate-500">[{l.time}]</span> {l.msg}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {integrationsTab === 'spec_sync' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-200/80 space-y-2">
                      <h4 className="text-xs font-bold text-indigo-950 flex items-center gap-2">
                        <Code2 size={16} className="text-indigo-600" />
                        Automatska Sinhronizacija SpecDev Modula sa Tablom
                      </h4>
                      <p className="text-[11px] text-indigo-800 leading-relaxed">
                        SpecDev modul sinhronizuje tehničke specifikacije i Gherkin akceptatne testove direktno sa karticama sprinta na ovoj tabli.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
                        <h5 className="text-xs font-bold text-slate-800">1. Generisanje Kartica iz Specifikacije</h5>
                        <p className="text-[11px] text-slate-500">
                          Gemini AI raščlanjuje vašu tehničku specifikaciju na konkretne zadatke sa Story Points i podzadacima.
                        </p>
                        <button
                          onClick={() => {
                            setIsIntegrationsModalOpen(false);
                            setIsSpecDevOpen(true);
                          }}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3 py-2 rounded-xl text-xs transition-all cursor-pointer"
                        >
                          Otveri SpecDev Center za Generisanje
                        </button>
                      </div>

                      <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-3">
                        <h5 className="text-xs font-bold text-slate-800">2. Provera Akceptatnih Kriterijuma</h5>
                        <p className="text-[11px] text-slate-500">
                          Automatska provera Gherkin (Given-When-Then) scenarija u odnosu na status povezanih kartica.
                        </p>
                        <button
                          onClick={() => {
                            setWebhookLogs(prev => [
                              { id: `log_${Date.now()}`, time: new Date().toLocaleTimeString(), msg: `🔍 [SpecDev Sync] Uspešno proverena 2 akceptatna scenarija. Kriterijumi su ispunjeni 100%.`, type: 'success' },
                              ...prev
                            ]);
                            setIntegrationsTab('webhooks');
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-2 rounded-xl text-xs transition-all cursor-pointer"
                        >
                          Pokreni Verifikaciju Akceptacije
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {integrationsTab === 'rules' && (
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold text-slate-800">Sistemska Pravila Automatizacije (P3 Rules Engine)</h4>

                    <div className="space-y-3">
                      {[
                        {
                          key: 'autoDoneOnSubtasks',
                          title: 'Automatski završi karticu po kompletiranju svih podzadataka',
                          desc: 'Kada su svi podzadaci označeni kao zavrešeni, kartica se automatski premešta u kolonu "Done".'
                        },
                        {
                          key: 'syncSpecStatus',
                          title: 'Sinhronizuj status SpecDev specifikacije sa statusom kartica',
                          desc: 'Kada sve kartice povezane sa specifikacijom pređu u Done, status specifikacije postaje "Odobreno/Approved".'
                        },
                        {
                          key: 'notifyRaciOnMove',
                          title: 'RACI Notifikacije pri promeni kolone',
                          desc: 'Šalje sistemsku notifikaciju članovima sa RACI ulogama (Responsible i Accountable) čim se promeni status kartice.'
                        },
                        {
                          key: 'ciBlockOnFail',
                          title: 'Automatsko označavanje kao "Blocked" pri padu CI/CD build-a',
                          desc: 'Ako GitHub/GitLab webhook prijavi grešku pri build-u, kartica dobija oznaku "Blocked".'
                        }
                      ].map(rule => {
                        const isEnabled = (automationRules as any)[rule.key];
                        return (
                          <div
                            key={rule.key}
                            onClick={() => setAutomationRules({ ...automationRules, [rule.key]: !isEnabled })}
                            className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                              isEnabled
                                ? 'bg-indigo-50/60 border-indigo-200 text-slate-800'
                                : 'bg-slate-50 border-slate-200/80 text-slate-500'
                            }`}
                          >
                            <div className="space-y-0.5 pr-4">
                              <h5 className="text-xs font-bold">{rule.title}</h5>
                              <p className="text-[11px] text-slate-500">{rule.desc}</p>
                            </div>
                            <div className={`w-10 h-6 rounded-full transition-colors relative shrink-0 p-0.5 ${isEnabled ? 'bg-indigo-600' : 'bg-slate-300'}`}>
                              <div className={`w-5 h-5 rounded-full bg-white transition-transform shadow-xs ${isEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                <button
                  onClick={() => setIsIntegrationsModalOpen(false)}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 px-6 rounded-xl transition-all cursor-pointer"
                >
                  Zatvori P3 Hub
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <SpecDevModal
        isOpen={isSpecDevOpen}
        onClose={() => setIsSpecDevOpen(false)}
        currentProjectId={selectedProjectId}
        projectName={projects.find(p => p.id === selectedProjectId)?.name}
        currentBoardId={selectedBoardId}
        boards={boards}
        allCards={cards}
        onRefreshCards={() => selectedBoardId && fetchBoardDetails(selectedBoardId, false)}
        onSelectCard={(c) => setActiveCard(c)}
      />

      {/* SmartPM Interactive Help & Documentation Modal */}
      <HelpModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        onOpenSpecDev={() => setIsSpecDevOpen(true)}
        onOpenHub={() => setIsIntegrationsModalOpen(true)}
        onOpenReport={handleGenerateSummary}
        onOpenPmoAi={() => setIsPmoAiOpen(true)}
      />

      {/* Floating SmartPM Copilot AI Assistant */}
      <SmartPMCopilot
        currentProjectName={projects.find(p => p.id === selectedProjectId)?.name}
        currentBoardName={boards.find(b => b.id === selectedBoardId)?.name}
        columnsCount={columns.length}
        cardsCount={cards.length}
        membersCount={currentStrategicData.members?.length || 0}
        columnNames={columns.map(c => c.name)}
        externalOpenState={isCopilotOpen}
        onCloseExternal={() => setIsCopilotOpen(false)}
      />

      {/* PMO AI Use Cases Studio Modal */}
      <PmoAiToolkitModal
        isOpen={isPmoAiOpen}
        onClose={() => setIsPmoAiOpen(false)}
        activeBoard={activeBoard || null}
        teamMembers={currentStrategicData.members || []}
        onRefreshBoard={() => selectedBoardId && fetchBoardDetails(selectedBoardId, false)}
      />
    </div>
  );
}
