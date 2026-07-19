import { useState, useEffect, FormEvent } from 'react';
import { Board as BoardType, Column as ColumnType, Card as CardType, Subtask, AIReport } from '../types.js';
import Column from './Column.tsx';
import CardModal from './CardModal.tsx';
import BoardSummaryModal from './BoardSummaryModal.tsx';
import ConfirmationModal from './ConfirmationModal.tsx';
import NotificationPanel from './NotificationPanel.tsx';
import { Sparkles, Plus, Layers, AlertCircle, RefreshCw, FolderPlus, Trash2, X, LayoutGrid, Trello, TrendingUp, Users, CheckCircle2, Calendar, Clock, Activity, Briefcase, Database, Milestone, ArrowRight, Sliders, Check, Sun, Moon, Bell } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Board() {
  const [boards, setBoards] = useState<BoardType[]>([]);
  const [selectedBoardId, setSelectedBoardId] = useState<string>('');
  
  const [columns, setColumns] = useState<ColumnType[]>([]);
  const [cards, setCards] = useState<CardType[]>([]);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);

  const [activeCard, setActiveCard] = useState<CardType | null>(null);

  // Dark/Light Mode Theme State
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

  // Active view tab (Roadmap, Bento Dashboard or Kanban)
  const [activeTab, setActiveTab] = useState<'roadmap' | 'dashboard' | 'kanban'>('roadmap');

  // Selected Phase in Roadmap view
  const [selectedPhase, setSelectedPhase] = useState<number>(1); // Default to active Phase 2 (index 1)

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

  // Fetch initial boards
  useEffect(() => {
    fetchBoards();
  }, []);

  // Fetch columns, cards, subtasks whenever boardId changes
  useEffect(() => {
    if (selectedBoardId) {
      fetchBoardDetails(selectedBoardId);
    }
  }, [selectedBoardId]);

  const fetchBoards = async () => {
    try {
      const res = await fetch('/api/boards');
      if (res.ok) {
        const data: BoardType[] = await res.json();
        setBoards(data);
        if (data.length > 0 && !selectedBoardId) {
          // Select default or first board
          const defaultBoard = data.find(b => b.name.includes('Semantra')) || data[0];
          setSelectedBoardId(defaultBoard.id);
        }
      }
    } catch (err) {
      console.error('Error fetching boards:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBoardDetails = async (boardId: string) => {
    setLoading(true);
    try {
      // Get Columns
      const colRes = await fetch(`/api/boards/${boardId}/columns`);
      if (!colRes.ok) throw new Error('Neuspešno učitavanje kolona');
      const cols: ColumnType[] = await colRes.json();
      setColumns(cols);

      // Gather cards for each column
      const allCards: CardType[] = [];
      const allSubtasks: Subtask[] = [];

      for (const col of cols) {
        const cardRes = await fetch(`/api/columns/${col.id}/cards`);
        if (cardRes.ok) {
          const cData: CardType[] = await cardRes.json();
          allCards.push(...cData);

          // Subtasks for cards
          for (const card of cData) {
            const subRes = await fetch(`/api/cards/${card.id}/subtasks`);
            if (subRes.ok) {
              const sData: Subtask[] = await subRes.json();
              allSubtasks.push(...sData);
            }
          }
        }
      }
      setCards(allCards);
      setSubtasks(allSubtasks);
      fetchUnreadCount(boardId);
    } catch (err) {
      console.error('Error fetching board details:', err);
    } finally {
      setLoading(false);
    }
  };

  // CREATE NEW BOARD
  const handleCreateBoard = async (e: FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    try {
      const res = await fetch('/api/boards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newBoardName.trim() })
      });
      if (res.ok) {
        const created: BoardType = await res.json();
        setBoards([...boards, created]);
        setSelectedBoardId(created.id);
        setNewBoardName('');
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
      title: 'Obriši tablu',
      message: `Da li ste sigurni da želite da trajno obrišete tablu "${activeBoard?.name || ''}" i sve njene zadatke? Ova akcija je nepovratna.`,
      confirmText: 'Obriši tablu',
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
      title: 'Obriši kolonu',
      message: `Da li ste sigurni da želite da trajno obrišete kolonu "${col?.name || ''}" i sve njene kartice? Ova akcija je nepovratna.`,
      confirmText: 'Obriši kolonu',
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
      fetchBoardDetails(selectedBoardId);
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
        if (activeCard && activeCard.id === cardId) {
          setActiveCard(updated);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // DELETE CARD FROM MODAL
  const handleDeleteCard = async (cardId: string) => {
    try {
      const res = await fetch(`/api/cards/${cardId}`, { method: 'DELETE' });
      if (res.ok) {
        setCards(cards.filter(c => c.id !== cardId));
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
        throw new Error(errData.error || 'Neuspešno generisanje izveštaja.');
      }

      const report: AIReport = await res.json();
      setBoardReport(report);
    } catch (err: any) {
      console.error(err);
      setReportError(err.message || 'Greška tokom generisanja analize table sa AI asistentom.');
    } finally {
      setIsReportLoading(false);
    }
  };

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
        const errData = await res.json();
        throw new Error(errData.error || 'Neuspešan uvoz zadataka.');
      }

      // Successful import! Let's refresh board details
      await fetchBoardDetails(selectedBoardId);
      
      // Clear inputs and close modal
      setImportText('');
      setIsImportModalOpen(false);
    } catch (err: any) {
      console.error('Bulk Import Error:', err);
      setImportError(err.message || 'Greška tokom uvoza zadataka.');
    } finally {
      setIsImportLoading(false);
    }
  };

  // Fallback / Defaults for strategic data per board
  const getBoardStrategicData = (board: BoardType | undefined) => {
    if (!board) {
      return {
        sponsor: 'Nije definisan',
        budget: 'Nije definisano',
        description: 'Strategijski plan i definicija projekta.',
        phases: [] as any[],
        members: [] as any[]
      };
    }

    const defaultMembers = [
      { id: 'm1', name: 'Slaviša G.', role: 'Projekt Menadžer', initials: 'SG', color: 'bg-indigo-600' },
      { id: 'm2', name: 'Milica K.', role: 'Backend Programer', initials: 'MK', color: 'bg-emerald-500' },
      { id: 'm3', name: 'Ana S.', role: 'UI/UX Dizajner', initials: 'AS', color: 'bg-amber-500' }
    ];

    const semantraPhases = [
      {
        id: 'p1',
        name: 'Faza 1: Istraživanje i Dizajn',
        shortName: 'Istraživanje i UX',
        status: 'completed' as const,
        timeline: '01.05. - 15.06.2026',
        progress: 100,
        description: 'Inicijalna faza projekta usmerena na istraživanje korisničkih potreba, dizajniranje žičanih modela (wireframes), postavljanje arhitekture sistema i specifikaciju tehničkih zahteva.',
        milestones: [
          { name: 'Korisnički intervjui i UX istraživanje', done: true },
          { name: 'Wireframes i interaktivni Figma prototip', done: true },
          { name: 'Definisanje tehničke arhitekture i šema baze', done: true }
        ],
        streamsInvolved: ['Dizajn', 'Backend']
      },
      {
        id: 'p2',
        name: 'Faza 2: Razvoj Core Sistema (MVP)',
        shortName: 'Core MVP Razvoj',
        status: 'active' as const,
        timeline: '16.06. - 31.08.2026',
        progress: 75,
        description: 'Aktivna faza razvoja bazičnih funkcionalnosti. Implementacija backend REST API servera, lokalnog skladišta podataka i interaktivnog Kanban interfejsa sa podrškom za pametno upravljanje i AI analitiku.',
        milestones: [
          { name: 'Postavljanje Vite i Tailwind CSS okruženja', done: true },
          { name: 'Izrada SQLite + REST API rutera u Expressu', done: true },
          { name: 'Razvoj Kanban table sa Drag & Drop premeštanjem', done: false },
          { name: 'Povezivanje Gemini API-ja za analitiku i subtaskove', done: false }
        ],
        streamsInvolved: ['Frontend', 'Backend', 'Dizajn']
      },
      {
        id: 'p3',
        name: 'Faza 3: Integracije i AI Moduli',
        shortName: 'Integracije i AI',
        status: 'planned' as const,
        timeline: '01.09. - 15.10.2026',
        progress: 15,
        description: 'Planirana integracija spoljnih sistema, implementacija Google OAuth autentifikacije i naprednih pametnih PM izveštaja sa automatskim predviđanjem sagorevanja (Burn rate status).',
        milestones: [
          { name: 'Google OAuth autentifikacija korisnika', done: false },
          { name: 'Integracija spoljnih repozitorijuma i import sistema', done: false },
          { name: 'Automatizovani AI PM izveštaji na nedeljnom nivou', done: false }
        ],
        streamsInvolved: ['Backend', 'DevOps']
      },
      {
        id: 'p4',
        name: 'Faza 4: QA, Poliranje i Lansiranje',
        shortName: 'QA i Lansiranje',
        status: 'planned' as const,
        timeline: '16.10. - 15.11.2026',
        progress: 0,
        description: 'Finalno testiranje performansi, optimizacija upita u bazi podataka, ispravljanje bagova, postavljanje CI/CD pipeline-a i puštanje aplikacije u produkciju na Cloud Run container sistem.',
        milestones: [
          { name: 'Sveobuhvatno QA i bezbednosno testiranje', done: false },
          { name: 'Optimizacija brzine odziva baze i upita', done: false },
          { name: 'Konfiguracija CI/CD pipeline-a i deployment', done: false }
        ],
        streamsInvolved: ['DevOps', 'Frontend']
      }
    ];

    const genericPhases = [
      {
        id: 'gp1',
        name: 'Faza 1: Planiranje i Analiza',
        shortName: 'Planiranje',
        status: 'completed' as const,
        timeline: '01.07. - 20.07.2026',
        progress: 100,
        description: 'Planiranje ciljeva projekta, analiza resursa, definisanje opsega rada i postavljanje prvih koraka.',
        milestones: [
          { name: 'Definisanje glavnih ciljeva i domena', done: true },
          { name: 'Podela uloga u timu', done: true }
        ],
        streamsInvolved: ['Dizajn', 'Backend']
      },
      {
        id: 'gp2',
        name: 'Faza 2: Implementacija i Razvoj',
        shortName: 'Izvršenje',
        status: 'active' as const,
        timeline: '21.07. - 31.08.2026',
        progress: 30,
        description: 'Glavni razvojni ciklus. Rad na funkcionalnostima, integraciji i povezivanju baze podataka sa klijentskim delom.',
        milestones: [
          { name: 'Kreiranje bazičnog prototipa', done: true },
          { name: 'Povezivanje baze i API ruta', done: false },
          { name: 'Dizajniranje korisničkog interfejsa', done: false }
        ],
        streamsInvolved: ['Frontend', 'Backend', 'Dizajn']
      },
      {
        id: 'gp3',
        name: 'Faza 3: Isporuka i Lansiranje',
        shortName: 'Lansiranje',
        status: 'planned' as const,
        timeline: '01.09. - 15.09.2026',
        progress: 0,
        description: 'Finalno poliranje, testiranje ispravnosti koda i funkcionalnosti, otklanjanje bagova i puštanje u rad.',
        milestones: [
          { name: 'Sveobuhvatno testiranje', done: false },
          { name: 'Lansiranje i prezentacija', done: false }
        ],
        streamsInvolved: ['DevOps', 'Frontend']
      }
    ];

    const isSemantra = board.name.includes('Semantra') || board.id === 'b3';

    return {
      sponsor: board.sponsor || (isSemantra ? 'Upravni Odbor Semantra d.o.o.' : 'Nije definisan'),
      budget: board.budget || (isSemantra ? '120 MD (Čovek-Dana)' : 'Nije definisano'),
      description: board.description || (isSemantra ? 'Sveobuhvatna Semantra platforma za semantičku pretragu i agilni menadžment. Cilj projekta je integracija naprednih jezičkih modela sa hibridnim Kanban tablama za automatizovano delegiranje podzadataka i pametnu analitiku performansi.' : `Strategijski plan i definicija za projekat "${board.name}". Podesite ciljeve i faze kako biste pratili napredak na visokom nivou.`),
      phases: board.phases || (isSemantra ? semantraPhases : genericPhases),
      members: board.members || defaultMembers
    };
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
        alert('Došlo je do greške prilikom čuvanja strategijskih podataka.');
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
        alert('Došlo je do greške prilikom čuvanja članova tima.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Dynamic Workstream metrics computer
  const getStreamMetrics = (streamName: string) => {
    let matchedCards = [];
    if (streamName === 'Dizajn') {
      matchedCards = cards.filter(c => c.tags.some(t => ['Dizajn', 'UI', 'Figma', 'UX'].includes(t)));
    } else if (streamName === 'Backend') {
      matchedCards = cards.filter(c => c.tags.some(t => ['Baza', 'Backend', 'Express', 'Auth', 'Security'].includes(t)));
    } else if (streamName === 'Frontend') {
      matchedCards = cards.filter(c => c.tags.some(t => ['Frontend', 'UI', 'Drag-and-Drop', 'Vite'].includes(t)));
    } else { // DevOps
      matchedCards = cards.filter(c => c.tags.some(t => ['DevOps', 'Vite', 'Deploy', 'Setup'].includes(t)));
    }

    const total = matchedCards.length;
    const doneCol = columns[columns.length - 1];
    const doneCards = doneCol ? matchedCards.filter(c => c.columnId === doneCol.id) : [];
    const completed = doneCards.length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    const totalSP = matchedCards.reduce((sum, c) => sum + (c.storyPoints || 0), 0);

    return { total, completed, progress, totalSP, cards: matchedCards };
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-slate-50 font-sans border-4 border-slate-200">
      {/* Top Navbar / Header */}
      <header className="h-16 bg-white border-b border-slate-200/80 px-6 flex items-center justify-between shrink-0 shadow-sm z-10">
        {/* Title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-md shadow-indigo-100">
            <Layers size={18} className="text-white rotate-12" />
          </div>
          <div>
            <h1 className="text-lg font-display font-extrabold text-slate-800 tracking-tight">
              SmartPM <span className="text-indigo-600 font-normal">AI Studio</span>
            </h1>
            <p className="text-[9px] font-mono text-slate-400 font-bold uppercase tracking-widest">Full-Stack Arhitektura v1.0</p>
          </div>
        </div>

        {/* Board Workspace Selector & Actions */}
        <div className="flex items-center flex-wrap gap-2.5">
          {/* Aktivni članovi projektnog tima */}
          {selectedBoardId && (
            <div className="hidden lg:flex items-center gap-2 mr-2 bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-1.5 shadow-sm">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-display">Članovi tima:</span>
              <div className="flex items-center -space-x-1.5">
                {currentStrategicData.members && currentStrategicData.members.length > 0 ? (
                  currentStrategicData.members.map((member: any) => (
                    <div
                      key={member.id}
                      className={`w-7 h-7 rounded-full ${member.color || 'bg-indigo-600'} border-2 border-white flex items-center justify-center text-[9px] text-white font-extrabold cursor-help shadow-xs hover:scale-110 transition-transform`}
                      title={`${member.name} (${member.role})`}
                    >
                      {member.initials}
                    </div>
                  ))
                ) : (
                  <span className="text-[10px] text-slate-400 italic">Nema članova</span>
                )}
              </div>
              <button
                onClick={handleOpenEditMembers}
                className="ml-1 p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all cursor-pointer"
                title="Upravljaj članovima tima"
              >
                <Users size={13} />
              </button>
            </div>
          )}

          {/* Boards dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
            <span className="text-xs font-semibold text-slate-500 font-display">Tabla:</span>
            {boards.length > 0 ? (
              <select
                value={selectedBoardId}
                onChange={(e) => setSelectedBoardId(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                {boards.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs text-slate-400">Kreirajte tablu</span>
            )}
          </div>

          {/* Create board button toggler */}
          {isCreatingBoard ? (
            <form onSubmit={handleCreateBoard} className="flex gap-1.5 items-center">
              <input
                type="text"
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
                placeholder="Ime nove table..."
                className="text-xs text-slate-700 bg-white border border-slate-300 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                autoFocus
              />
              <button
                type="submit"
                className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-3 py-2 rounded-lg transition-colors shadow-sm"
              >
                Kreiraj
              </button>
              <button
                type="button"
                onClick={() => setIsCreatingBoard(false)}
                className="text-xs text-slate-500 hover:bg-slate-200 px-2 py-2 rounded-lg"
              >
                Otkaži
              </button>
            </form>
          ) : (
            <button
              onClick={() => setIsCreatingBoard(true)}
              className="text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 text-indigo-700 py-2 px-3 rounded-xl flex items-center gap-1 transition-all shrink-0"
            >
              <FolderPlus size={14} />
              Nova tabla
            </button>
          )}

          {boards.length > 1 && (
            <button
              onClick={handleDeleteBoard}
              className="p-2 border border-slate-200 bg-slate-50 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
              title="Obriši trenutnu tablu"
            >
              <Trash2 size={14} />
            </button>
          )}

          {/* Bulk Import Button */}
          {selectedBoardId && columns.length > 0 && (
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="text-xs font-semibold bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 py-2 px-3 rounded-xl flex items-center gap-1.5 transition-all shrink-0"
              title="Uvezi zadatke u backlog"
            >
              <Layers size={14} className="text-slate-500" />
              Uvoz zadataka
            </button>
          )}

          {/* AI Board Report Trigger */}
          {selectedBoardId && (
            <button
              onClick={handleGenerateSummary}
              disabled={isReportLoading || columns.length === 0}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-semibold py-2 px-4 rounded-xl flex items-center gap-1.5 shadow-md hover:shadow-lg disabled:shadow-none transition-all animate-glow disabled:cursor-not-allowed shrink-0"
            >
              <Sparkles size={14} className={isReportLoading ? "animate-spin" : ""} />
              {isReportLoading ? 'Generisanje analize...' : 'Pametni Izveštaj'}
            </button>
          )}

          {/* Dark / Light Mode Toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl transition-all shadow-sm cursor-pointer flex items-center justify-center shrink-0"
            title={darkMode ? "Prebaci na svetli režim" : "Prebaci na tamni režim"}
          >
            {darkMode ? <Sun size={15} className="text-amber-500" /> : <Moon size={15} />}
          </button>

          {/* Notification Bell Trigger */}
          {selectedBoardId && (
            <button
              onClick={() => setIsNotificationsOpen(true)}
              className="p-2 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl transition-all shadow-sm cursor-pointer flex items-center justify-center shrink-0 relative"
              title="Prikaži obaveštenja"
            >
              <Bell size={15} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-600 text-white font-bold font-mono text-[8px] h-4 w-4 rounded-full flex items-center justify-center ring-2 ring-white dark:ring-slate-900 animate-pulse select-none">
                  {unreadCount}
                </span>
              )}
            </button>
          )}
        </div>
      </header>

      {/* Persistent Project View Selector Sub-Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-indigo-600 font-mono uppercase tracking-widest bg-indigo-50 px-2 py-0.5 rounded">
                Glavni Projekat: SmartPM
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="Status: Aktivan" />
              <span className="text-[10px] text-slate-400 font-medium">U toku: Faza 2 (Razvoj MVP-a)</span>
            </div>
            <h2 className="text-sm font-extrabold text-slate-700 tracking-tight mt-0.5 flex items-center gap-2">
              <span>{activeBoard ? activeBoard.name : 'Radni prostor'}</span>
              <span className="text-[10px] text-slate-400 font-normal">| {columns.length} kolona • {cards.length} zadataka</span>
            </h2>
          </div>
        </div>

        {/* Unified 3-Tier View Switcher */}
        <div className="flex items-center gap-2 bg-slate-100/80 p-1 rounded-xl border border-slate-200/40">
          <button
            type="button"
            onClick={() => setActiveTab('roadmap')}
            className={`text-xs font-bold px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all ${
              activeTab === 'roadmap'
                ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <TrendingUp size={13} />
            <span>Strategijski Pregled</span>
          </button>
          
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`text-xs font-bold px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all ${
              activeTab === 'dashboard'
                ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <LayoutGrid size={13} />
            <span>Operativna Analitika</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('kanban')}
            className={`text-xs font-bold px-3.5 py-1.5 rounded-lg flex items-center gap-2 transition-all ${
              activeTab === 'kanban'
                ? 'bg-white text-indigo-700 shadow-xs font-semibold'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Trello size={13} />
            <span>Kanban Izvršenje</span>
          </button>
        </div>
      </div>

      {/* Main Content Area styled as a Bento Grid */}
      <main className="flex-1 p-5 grid grid-cols-12 gap-5 overflow-hidden">
        {activeTab === 'roadmap' ? (
          /* STRATEGIJSKI PREGLED (Phases & Streams) */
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
                      <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-display">Definicija i Obim Projekta</h3>
                    </div>
                    {selectedBoardId && (
                      <button
                        onClick={handleOpenEditStrategic}
                        className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 transition-all cursor-pointer flex items-center gap-1 border border-indigo-100/50"
                      >
                        <Sliders size={11} />
                        Uredi Strategiju
                      </button>
                    )}
                  </div>
                  <h4 className="text-lg font-extrabold text-slate-800 tracking-tight font-display mb-2">
                    {activeBoard ? activeBoard.name : 'Radni prostor'}
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-3xl mb-4">
                    {currentStrategicData.description}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">Sponzor Projekta</span>
                    <span className="text-xs font-bold text-slate-700">{currentStrategicData.sponsor}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">Ukupan Budžet</span>
                    <span className="text-xs font-bold text-indigo-600 font-mono">{currentStrategicData.budget}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">Ukupan Progres</span>
                    <span className="text-xs font-bold text-emerald-600 font-mono">
                      {projectPhases.length > 0 
                        ? `${Math.round(projectPhases.reduce((sum, p) => sum + p.progress, 0) / projectPhases.length)}% Završeno`
                        : '0% Završeno'}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase block tracking-wider">Tehnološki Stack</span>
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
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-display">Strategijske Faze Projekta</h3>
                  </div>
                  {projectPhases.length > 0 && (
                    <span className="text-[10px] text-slate-400 font-semibold italic">Kliknite na fazu za detalje</span>
                  )}
                </div>

                {projectPhases.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center py-10 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 p-6">
                    <Milestone size={24} className="text-slate-300 mb-2" />
                    <span className="text-xs font-bold text-slate-600">Nema definisanih strategijskih faza</span>
                    <p className="text-[11px] text-slate-400 mt-1 max-w-sm">
                      Strategijske faze i ciljevi pomažu u vizuelizaciji roadmapa na visokom nivou. Kliknite na dugme "Uredi Strategiju" iznad da biste kreirali prve faze i milestones za ovaj projekat.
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
                            className={`p-3.5 rounded-xl border text-left transition-all relative overflow-hidden flex flex-col justify-between ${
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
                                {phase.status === 'completed' ? 'Završeno' :
                                 phase.status === 'active' ? 'Aktivno' : 'Planirano'}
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
                              Detalji Izabrane Faze
                            </span>
                            <h4 className="text-sm font-extrabold text-slate-800 font-display mt-0.5">
                              {projectPhases[safeSelectedPhase].name}
                            </h4>
                          </div>
                          <p className="text-xs text-slate-500 leading-relaxed">
                            {projectPhases[safeSelectedPhase].description}
                          </p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            <span className="text-[9px] text-slate-400 font-bold uppercase font-mono mr-1 self-center">Aktivni tokovi:</span>
                            {projectPhases[safeSelectedPhase].streamsInvolved && projectPhases[safeSelectedPhase].streamsInvolved.length > 0 ? (
                              projectPhases[safeSelectedPhase].streamsInvolved.map(stream => (
                                <span key={stream} className="text-[9px] font-bold font-display px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                                  {stream}
                                </span>
                              ))
                            ) : (
                              <span className="text-[9px] text-slate-400 italic font-medium">Nema izabranih tokova</span>
                            )}
                          </div>
                        </div>

                        {/* Milestones list for selected phase */}
                        <div className="w-full md:w-64 bg-white border border-slate-200/60 rounded-xl p-3.5 space-y-2.5">
                          <span className="text-[9px] font-bold text-slate-400 uppercase block tracking-wider font-mono">
                            Ključni Milestones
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
                              <span className="text-[10.5px] text-slate-400 italic block">Nema definisanih milestones</span>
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
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-display">Aktivni Tokovi Rada (Streams)</h3>
                  </div>
                  <p className="text-[11px] text-slate-400 font-medium mb-4 leading-relaxed">
                    Sistem rada podeljen je na paralelne smerove. Svaki smer je povezan sa specifičnim tagovima na Kanban tabli.
                  </p>

                  <div className="space-y-4">
                    {[
                      { id: 'Dizajn', name: 'Dizajn i UX (Figma)', lead: 'Ana (AS)', color: 'bg-pink-500', iconColor: 'text-pink-600' },
                      { id: 'Backend', name: 'Backend i DB (Express)', lead: 'Slaviša (JD)', color: 'bg-blue-500', iconColor: 'text-blue-600' },
                      { id: 'Frontend', name: 'Frontend Razvoj (Vite)', lead: 'Marko (MK)', color: 'bg-emerald-500', iconColor: 'text-emerald-600' },
                      { id: 'DevOps', name: 'DevOps i Cloud Run', lead: 'Marko (MK)', color: 'bg-amber-500', iconColor: 'text-amber-600' }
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
                              {metrics.totalSP} SP • {metrics.total} zad.
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-[9px] font-bold text-slate-500">
                              <span>Završenost toka</span>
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
                  <div className="flex items-center gap-2 mb-3">
                    <div className="p-1.5 bg-white/10 text-indigo-300 rounded-lg">
                      <LayoutGrid size={16} />
                    </div>
                    <h3 className="text-xs font-bold text-indigo-200 uppercase tracking-wider font-display">Matrica Usklađenosti</h3>
                  </div>
                  <p className="text-[11px] text-indigo-200 font-medium mb-3 leading-relaxed">
                    Pregled deliverablesa po fazama i tokovima. Zelena boja označava završene pakete, dok plava označava aktivne.
                  </p>

                  <div className="space-y-2">
                    {/* Tiny representation of the Matrix */}
                    <div className="grid grid-cols-4 gap-1.5 text-center text-[8px] font-mono font-bold text-indigo-300 pb-1">
                      <span>UX/UI</span>
                      <span>BACKEND</span>
                      <span>FRONT</span>
                      <span>DEVOPS</span>
                    </div>

                    {[
                      { name: 'F1: Istraživanje', s: ['done', 'done', 'done', 'done'] },
                      { name: 'F2: Razvoj MVP', s: ['active', 'active', 'active', 'active'] },
                      { name: 'F3: Integracije', s: ['planned', 'planned', 'planned', 'planned'] },
                      { name: 'F4: QA & Launch', s: ['planned', 'planned', 'planned', 'planned'] }
                    ].map((row, rIdx) => (
                      <div key={row.name} className="flex items-center justify-between gap-2 bg-white/5 rounded-lg p-2 border border-white/5">
                        <span className="text-[9px] font-bold text-indigo-100 truncate w-20">{row.name}</span>
                        <div className="flex gap-1.5">
                          {row.s.map((status, cIdx) => (
                            <span
                              key={cIdx}
                              className={`w-3.5 h-3.5 rounded-md flex items-center justify-center shrink-0 text-[8px] font-bold font-mono ${
                                status === 'done' ? 'bg-emerald-500/80 text-white' :
                                status === 'active' ? 'bg-sky-400/80 text-indigo-950 animate-pulse' :
                                'bg-white/10 text-indigo-300'
                              }`}
                              title={status === 'done' ? 'Završeno' : status === 'active' ? 'U toku' : 'Planirano'}
                            >
                              {status === 'done' ? '✓' : status === 'active' ? '●' : '○'}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-white/10 text-center">
                  <button
                    onClick={() => setActiveTab('kanban')}
                    className="w-full bg-white text-indigo-950 hover:bg-slate-100 font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all"
                  >
                    <span>Pređi na Operativno Izvršenje (Kanban)</span>
                    <ArrowRight size={13} />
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
                  <h3 className="text-xs font-bold text-slate-800 font-display">Aktivne Table i Projekti</h3>
                </div>
                <p className="text-[11px] text-slate-400 font-medium mb-4 leading-relaxed">
                  Izaberite radni prostor ili kreirajte novu tablu za upravljanje zadacima i saradnju sa kolegama.
                </p>

                {/* Boards List */}
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {boards.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setSelectedBoardId(b.id)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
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
                  <span className="font-semibold text-slate-500 font-display font-medium">Završenost projekta</span>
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
                  <span>UKUPNO: {cards.length} zadataka</span>
                  <span>ZAVRŠENO: {(() => {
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
                      <h3 className="text-xs font-bold text-slate-800 font-display">Aktivni i Urgentni Zadaci</h3>
                      <p className="text-[10px] text-slate-400 font-medium">Zadaci u razvoju sa najvišim prioritetom i story points</p>
                    </div>
                  </div>
                  <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2.5 py-1 rounded-lg font-mono">
                    U radu: {cards.filter(c => {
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
                      const colName = columns.find((col) => col.id === card.columnId)?.name || 'Planirano';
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
                                  {card.difficulty === 'high' ? 'Teško' : card.difficulty === 'medium' ? 'Srednje' : 'Lako'}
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
                            <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[9px] text-slate-600 font-bold" title="Dodeljeno">
                              {(() => {
                                const names = ['Slaviša', 'Marko', 'Ana'];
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
                      Nema aktivnih zadataka na ovoj tabli. Dodajte nove kartice da se pojave ovde.
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400 font-medium">
                <span>* Kliknite na bilo koji zadatak da biste otvorili detalje, podzadatke i komentarisanje</span>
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
                    <h3 className="font-bold text-xs font-display tracking-tight text-white">SmartPM AI Preporuke</h3>
                  </div>
                  <span className="text-[9px] uppercase font-mono font-bold tracking-widest px-2 py-0.5 rounded bg-white/10 border border-white/10 text-indigo-200">
                    AI Active
                  </span>
                </div>

                <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/15 space-y-3">
                  <p className="text-[11px] text-indigo-100 font-semibold">
                    Analiza stanja trenutne table:
                  </p>
                  
                  {cards.length > 0 ? (
                    <div className="space-y-2 text-[10.5px] text-indigo-200/90 leading-relaxed font-medium">
                      <p>Imate <strong className="text-white">{cards.length} zadataka</strong> sa ukupno <strong className="text-white">
                        {cards.reduce((acc, c) => acc + (c.storyPoints || 0), 0)} Story Points
                      </strong>.</p>
                      <p>• Prosečna kompleksnost: <strong className="text-white">
                        {cards.length > 0 ? (cards.reduce((acc, c) => acc + (c.storyPoints || 0), 0) / cards.length).toFixed(1) : '0'} SP
                      </strong> po zadatku.</p>
                      <p>• Predlog PM-a: Završite tekuće zadatke u koloni <strong className="text-white font-semibold">U radu</strong> pre uvoženja novih stavki.</p>
                    </div>
                  ) : (
                    <p className="text-[10.5px] text-indigo-200/90 leading-relaxed">
                      Nema kartica. Pokrenite Pametni PM uvoz ili kreirajte zadatke ručno za AI predloge.
                    </p>
                  )}

                  <div className="pt-2 border-t border-white/10 flex justify-between items-center text-[9px] text-indigo-300 font-mono">
                    <span>BURN RATE STATUS</span>
                    <span className="text-emerald-400 font-bold">STABILAN</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 relative z-10">
                <button
                  onClick={handleGenerateSummary}
                  disabled={isReportLoading || columns.length === 0}
                  className="w-full bg-white hover:bg-slate-100 disabled:bg-slate-400 text-indigo-950 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-lg transition-all active:scale-98 disabled:cursor-not-allowed"
                >
                  <Sparkles size={13} className={isReportLoading ? "animate-spin" : ""} />
                  {isReportLoading ? 'Generisanje izveštaja...' : 'Generiši Pametni Izveštaj'}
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
                  <h3 className="text-xs font-bold text-slate-800 font-display">Dijagnostika & Uska Grla</h3>
                </div>
                <p className="text-[11px] text-slate-400 font-medium mb-4 leading-relaxed">
                  Pametno detektovanje zastoja u isporuci i analiza nagomilanih kartica u kolonama.
                </p>

                {/* Bottleneck evaluation block */}
                {(() => {
                  if (columns.length === 0 || cards.length === 0) {
                    return (
                      <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-xl text-center">
                        <CheckCircle2 className="mx-auto text-emerald-500 mb-2" size={20} />
                        <span className="text-xs font-bold text-emerald-800 block">Nema uskih grla</span>
                        <p className="text-[10px] text-emerald-600 mt-1">Svi zadaci teku nesmetano kroz definisane kolone.</p>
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
                        <span className="text-xs font-bold text-emerald-800 block">Stabilan protok</span>
                        <p className="text-[10px] text-emerald-600 mt-1">Kartice su ravnomerno raspoređene po fazama rada.</p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-3">
                      <div className="p-3.5 bg-rose-50/50 border border-rose-100 rounded-xl flex items-start gap-3">
                        <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse mt-1.5 shrink-0" />
                        <div>
                          <span className="text-xs font-bold text-slate-700 block">
                            Zagušenje u koloni "{bottleneckCol.name}"
                          </span>
                          <span className="text-[10px] text-rose-600 font-bold block mt-0.5">
                            Zadržano {maxCards} zadatka ({Math.round((maxCards / cards.length) * 100)}% ukupne table)
                          </span>
                        </div>
                      </div>

                      {/* Recommend box */}
                      <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block font-mono">
                          PREPORUKA PM ASISTENTA:
                        </span>
                        <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                          Prerasporedite resurse na kolonu <strong className="text-indigo-600">"{bottleneckCol.name}"</strong> kako biste pomogli timu da otkloni zastoje i omogući dalji protok.
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[9px] text-slate-400 font-mono font-medium">
                <span>DIJAGNOSTIKA TOKA RADA</span>
                <span>OSVEŽENO</span>
              </div>
            </div>

            {/* CARD 5: Team workload & Story Points Allocation (Col-span 1) */}
            <div id="bento-card-workload" className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                    <Users size={16} />
                  </div>
                  <h3 className="text-xs font-bold text-slate-800 font-display">Opterećenje Članova Tima</h3>
                </div>
                <p className="text-[11px] text-slate-400 font-medium mb-4 leading-relaxed">
                  Raspodela Story Points bodova i aktivnih kartica po developerima i dizajnerima.
                </p>

                {/* Team Workload split */}
                <div className="space-y-3.5">
                  {[
                    { name: 'Slaviša (JD)', role: 'Lead Developer', initials: 'JD', color: 'bg-blue-500', index: 0 },
                    { name: 'Marko (MK)', role: 'Full-Stack Developer', initials: 'MK', color: 'bg-emerald-500', index: 1 },
                    { name: 'Ana (AS)', role: 'UX/UI Designer', initials: 'AS', color: 'bg-amber-500', index: 2 }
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
                              {memberCards.length} zadatka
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
                <span>MAKSIMALAN KAPACITET: 20 SP</span>
                <span>STATUS: BALANSIRANO</span>
              </div>
            </div>

          </div>
        ) : (
          <>
            {/* Left Section: Kanban Board columns (8 out of 12 columns) */}
            <div className="col-span-12 xl:col-span-8 flex flex-col gap-4 overflow-hidden h-full">

              {/* Columns Scrollable wrapper */}
              <div className="flex-1 overflow-x-auto flex gap-4 items-start pb-4 pr-1">
            {loading ? (
              <div className="flex-1 flex flex-col items-center justify-center h-64 text-slate-400 gap-3">
                <RefreshCw size={24} className="animate-spin text-indigo-500" />
                <span className="text-sm font-medium font-display">Učitavanje Kanban table...</span>
              </div>
            ) : (
              <>
                {/* Render Columns */}
                {columns.map((col) => (
                  <Column
                    key={col.id}
                    column={col}
                    cards={cards.filter((c) => c.columnId === col.id).sort((a, b) => a.position - b.position)}
                    onAddCard={handleAddCard}
                    onRenameColumn={handleRenameColumn}
                    onDeleteColumn={handleDeleteColumn}
                    onMoveCard={handleMoveCard}
                    onOpenCardDetails={setActiveCard}
                    members={boards.find(b => b.id === selectedBoardId)?.members || []}
                  />
                ))}

                {/* Create New Column Trigger */}
                {selectedBoardId && (
                  <div className="w-72 shrink-0">
                    {isCreatingCol ? (
                      <form onSubmit={handleCreateColumn} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
                        <input
                          type="text"
                          value={newColName}
                          onChange={(e) => setNewColName(e.target.value)}
                          placeholder="Ime nove kolone..."
                          className="w-full text-xs text-slate-700 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:bg-white"
                          autoFocus
                        />
                        <div className="flex gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => setIsCreatingCol(false)}
                            className="text-xs font-semibold px-3 py-1.5 text-slate-500 hover:bg-slate-200 rounded-lg transition-colors"
                          >
                            Otkaži
                          </button>
                          <button
                            type="submit"
                            className="text-xs font-semibold px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors shadow-sm"
                          >
                            Dodaj kolonu
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        onClick={() => setIsCreatingCol(true)}
                        className="w-full text-xs font-bold text-slate-500 hover:text-indigo-600 flex items-center justify-center gap-1.5 py-4 bg-slate-200/40 hover:bg-indigo-50/50 border border-dashed border-slate-300 rounded-2xl transition-all cursor-pointer hover:border-indigo-200"
                      >
                        <Plus size={16} />
                        Dodaj kolonu
                      </button>
                    )}
                  </div>
                )}

                {boards.length === 0 && (
                  <div className="flex-1 flex flex-col items-center justify-center py-16 text-slate-400 gap-2">
                    <AlertCircle size={24} className="text-slate-400" />
                    <span className="text-sm font-medium">Nema kreiranih tabli. Kliknite na dugme "Nova tabla" iznad da biste počeli.</span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Right Section: Bento Widgets Panel (4 out of 12 columns) */}
        <div className="hidden xl:flex col-span-4 flex-col gap-5 overflow-hidden h-full">
          
          {/* BENTO CARD 1: SmartPM Assistant widget (Navy / Indigo card) */}
          <div className="flex-1 bg-indigo-950 rounded-2xl p-5 text-white flex flex-col shadow-xl relative overflow-hidden">
            {/* Blurred background decoration like in design */}
            <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
            
            <div className="relative z-10 flex flex-col h-full justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-900/50">
                      <Sparkles size={14} className="text-white animate-pulse" />
                    </div>
                    <h3 className="font-bold text-sm font-display tracking-tight text-white">SmartPM Asistent</h3>
                  </div>
                  <span className="text-[9px] uppercase font-mono font-bold tracking-widest px-2 py-0.5 rounded bg-white/10 border border-white/10 text-indigo-200">
                    AI Active
                  </span>
                </div>

                {/* Content body */}
                <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/15">
                  <p className="text-[11px] text-indigo-100 font-semibold mb-2">
                    {cards.length > 0 
                      ? 'Predlozi subtaskova za aktivni zadatak:' 
                      : 'Dobrodošli u SmartPM'
                    }
                  </p>
                  
                  {cards.length > 0 ? (
                    <div className="space-y-1 text-[11px] text-indigo-100/95 font-medium leading-relaxed">
                      <p className="font-bold text-white mb-1.5 truncate">"{cards[0]?.title}"</p>
                      <ul className="space-y-1 text-indigo-200/90 text-[10px]">
                        <li>• Konfiguriši i testiraj integraciju</li>
                        <li>• Pripremi bazu podataka za deployment</li>
                        <li>• Definiši callback rute i sigurnosni payload</li>
                        <li>• Napravi frontend proveru ispravnosti</li>
                      </ul>
                    </div>
                  ) : (
                    <div className="space-y-2 text-[11px] text-indigo-100/90 leading-relaxed">
                      <p>Još uvek niste dodali kartice u ovu tablu.</p>
                      <p className="text-[10px] text-indigo-300">Dodajte kolonu i dodajte prve kartice kako bi AI mogao da pruži pametne sugestije i podeli ih u subtaskove.</p>
                    </div>
                  )}

                  <div className="mt-3 pt-3 border-t border-white/10 flex justify-between items-center">
                    <span className="text-[9px] text-indigo-300 italic font-mono uppercase tracking-widest">
                      JSON MODE: Active
                    </span>
                    <button
                      onClick={handleGenerateSummary}
                      disabled={isReportLoading || columns.length === 0}
                      className="bg-white hover:bg-slate-100 disabled:bg-slate-400 text-indigo-950 font-bold px-3 py-1.5 rounded-lg text-[10px] shadow-md transition-all active:scale-95 disabled:cursor-not-allowed"
                    >
                      {isReportLoading ? 'Generisanje...' : 'PRIMENI'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Status Section */}
              <div className="bg-indigo-900/40 border border-white/10 rounded-xl p-3.5 mt-4">
                <p className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider mb-1.5">Status Projekta</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-display text-white">
                    {(() => {
                      const total = cards.length;
                      if (total === 0) return '0%';
                      const doneCol = columns[columns.length - 1];
                      if (!doneCol) return '0%';
                      const doneCount = cards.filter(c => c.columnId === doneCol.id).length;
                      return `${Math.round((doneCount / total) * 100)}%`;
                    })()}
                  </span>
                  <span className="text-[10px] text-indigo-300/90 font-medium">Faza 1 kompletirana</span>
                </div>
                <div className="h-1.5 w-full bg-indigo-950/50 rounded-full mt-2 overflow-hidden">
                  <div 
                    className="h-full bg-emerald-400 rounded-full transition-all duration-500" 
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
                  <span className="text-[10px] font-normal text-slate-400 font-sans block mt-1">SP/dan</span>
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

            {/* Right Box: Critical Bottlenecks (Kritična Grla) */}
            <div className="flex flex-col justify-between border-l border-slate-100 pl-3">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-display block mb-1">
                  Kritična Grla
                </span>
                
                {/* Dynamically calculated bottleneck */}
                {(() => {
                  if (columns.length === 0 || cards.length === 0) {
                    return (
                      <div className="flex flex-col gap-1 mt-1.5">
                        <div className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                          <span className="text-[10px] font-semibold text-slate-500">Nema uskih grla</span>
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
                          <span className="text-[10px] font-semibold text-slate-500">Nema nagomilavanja</span>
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
                        Zadržano: <span className="text-rose-600 font-bold">{maxCards}</span> zadatka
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
          </>
        )}
      </main>

      {/* FOOTER */}
      <footer className="h-8 bg-slate-100 border-t border-slate-200 px-6 flex items-center justify-between shrink-0 text-[10px] font-medium text-slate-500 uppercase tracking-widest font-mono">
        <div>
          Povezano sa: <span className="text-indigo-600 font-semibold">SQLite + REST API (Lokalno)</span>
        </div>
        <div className="flex gap-4">
          <span>Latencija: 24ms</span>
          <span>Sledeći AI Backup: 14:00h</span>
        </div>
      </footer>

      {/* Error messages overlay */}
      {reportError && (
        <div className="absolute bottom-6 right-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-sm shadow-xl flex items-start gap-2 max-w-md animate-glow z-45">
          <AlertCircle size={18} className="shrink-0 mt-0.5 text-rose-600" />
          <div>
            <span className="font-bold font-display block">Došlo je do greške</span>
            <p className="text-slate-600 text-xs mt-1 leading-relaxed">{reportError}</p>
            <button onClick={() => setReportError(null)} className="text-xs font-semibold text-rose-700 mt-2 hover:underline">Zatvori</button>
          </div>
        </div>
      )}

      {/* Card Details Modal (Overlay) */}
      <AnimatePresence>
        {activeCard && (
          <CardModal
            card={activeCard}
            columnName={columns.find((c) => c.id === activeCard.columnId)?.name || ''}
            onClose={() => {
              setActiveCard(null);
              if (selectedBoardId) fetchBoardDetails(selectedBoardId); // Refresh subtasks/badges count on close
            }}
            onUpdateCard={handleUpdateCard}
            onDeleteCard={handleDeleteCard}
            triggerConfirm={triggerConfirmation}
            members={boards.find(b => b.id === selectedBoardId)?.members || []}
          />
        )}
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
                    <h3 className="text-sm font-bold text-slate-800 font-display">Masovni uvoz zadataka</h3>
                    <p className="text-[10px] text-slate-400 font-medium">Uvezite listu planiranih zadataka direktno u kolonu</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleBulkImport} className="p-6 space-y-4 flex-1">
                {/* Select target column */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 font-display">Odredišna kolona</label>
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
                    <label className="text-xs font-bold text-slate-700 font-display">Tekst planiranja / Spisak zadataka</label>
                    <span className="text-[9px] text-slate-400 font-mono font-medium">Unesite stavke</span>
                  </div>
                  <textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    rows={8}
                    className="w-full text-xs text-slate-600 border border-slate-200 rounded-xl p-3.5 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none resize-none bg-slate-50/40 hover:bg-white transition-colors"
                    placeholder={`Unesite zadatke. Primer:\n- Napraviti Google login dugme na login ekranu i podesiti OAuth rute\n- Dizajnirati bazu podataka za komentare i omogućiti perzistenciju na disku\n- Implementirati vizuelni bento grid layout za statistiku i burn rate`}
                    required
                  />
                </div>

                {/* AI Parsing Option */}
                <div className="p-3.5 bg-indigo-50/50 border border-indigo-100/60 rounded-xl flex items-start gap-3">
                  <input
                    id="import-ai-toggle"
                    type="checkbox"
                    checked={importUseAi}
                    onChange={(e) => setImportUseAi(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 border-slate-300 rounded-sm focus:ring-indigo-500 mt-0.5"
                  />
                  <label htmlFor="import-ai-toggle" className="select-none cursor-pointer">
                    <span className="text-xs font-bold text-indigo-900 block font-display flex items-center gap-1">
                      <Sparkles size={12} className="text-indigo-600 animate-pulse" />
                      Koristi Pametni PM uvoz (AI Mode)
                    </span>
                    <span className="text-[10px] text-indigo-700/80 mt-0.5 block leading-relaxed">
                      AI će automatski prepoznati zadatke, formulisati jasne naslove, generisati tehničke opise, Story Points, nivo težine i preporučene tagove. Ako je isključeno, zadaci će biti uvezeni liniju-po-liniju kao obične kartice.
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
                    className="text-xs font-semibold px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-xl transition-all"
                  >
                    Otkaži
                  </button>
                  <button
                    type="submit"
                    disabled={isImportLoading || !importText.trim()}
                    className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-bold py-2.5 px-5 rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-indigo-100 disabled:shadow-none transition-all disabled:cursor-not-allowed"
                  >
                    {isImportLoading ? (
                      <>
                        <RefreshCw size={13} className="animate-spin" />
                        Uvoženje i parsiranje zadataka...
                      </>
                    ) : (
                      <>
                        {importUseAi ? <Sparkles size={13} /> : <Layers size={13} />}
                        Započni masovni uvoz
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
                    <h3 className="text-sm font-bold text-slate-800 font-display">Podešavanje Strategijskog Plana</h3>
                    <p className="text-[10px] text-slate-400 font-medium">Uredite obim, faze i ključne milestones projekta</p>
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
                    Metapodaci i Obim Projekta
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 font-display">Sponzor Projekta</label>
                      <input
                        type="text"
                        value={editSponsor}
                        onChange={(e) => setEditSponsor(e.target.value)}
                        placeholder="Npr. AI Studio Executive"
                        className="w-full text-xs text-slate-600 border border-slate-200 rounded-xl p-2.5 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none bg-white"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 font-display">Ukupan Budžet</label>
                      <input
                        type="text"
                        value={editBudget}
                        onChange={(e) => setEditBudget(e.target.value)}
                        placeholder="Npr. 140 MD (Man-Days)"
                        className="w-full text-xs text-slate-600 border border-slate-200 rounded-xl p-2.5 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none bg-white"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 font-display">Opis i Obim Projekta</label>
                    <textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      rows={3}
                      placeholder="Unesite kratak opis ciljeva i obima ovog projekta..."
                      className="w-full text-xs text-slate-600 border border-slate-200 rounded-xl p-2.5 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none bg-white resize-none"
                    />
                  </div>
                </div>

                {/* Phases Section */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-display">
                      Strategijske Faze ({editPhases.length})
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        const newPhase = {
                          id: 'p_' + Math.random().toString(36).substring(2, 9),
                          name: 'Faza ' + (editPhases.length + 1) + ': Nova Faza',
                          shortName: 'Nova Faza',
                          status: 'planned',
                          timeline: '01.01. - 31.12.2026',
                          progress: 0,
                          description: 'Unesite opis ciljeva ove faze rada...',
                          milestones: [],
                          streamsInvolved: []
                        };
                        setEditPhases([...editPhases, newPhase]);
                      }}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all cursor-pointer border border-indigo-100/50"
                    >
                      <Plus size={14} />
                      Dodaj novu fazu
                    </button>
                  </div>

                  {editPhases.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                      Nema definisanih faza. Kliknite na dugme iznad da biste dodali prvu fazu.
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
                                title: 'Ukloni fazu',
                                message: `Da li ste sigurni da želite da uklonite strategijsku fazu "${phase.name || phase.shortName || ''}"?`,
                                confirmText: 'Ukloni fazu',
                                isDestructive: true,
                                onConfirm: () => {
                                  setEditPhases(editPhases.filter((_, idx) => idx !== pIdx));
                                }
                              });
                            }}
                            className="absolute right-3 top-3 p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                            title="Ukloni ovu fazu"
                          >
                            <Trash2 size={14} />
                          </button>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">Puni naziv faze</label>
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
                              <label className="text-[10px] font-bold text-slate-500 uppercase">Kraći naziv (za timeline)</label>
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
                                className="w-full text-xs text-slate-700 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 focus:outline-none bg-white"
                              >
                                <option value="planned">Planirano</option>
                                <option value="active">Aktivno</option>
                                <option value="completed">Završeno</option>
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase">Vremenski okvir</label>
                              <input
                                type="text"
                                value={phase.timeline}
                                onChange={(e) => {
                                  const updated = [...editPhases];
                                  updated[pIdx].timeline = e.target.value;
                                  setEditPhases(updated);
                                }}
                                placeholder="Npr. 01.05. - 15.06.2026"
                                className="w-full text-xs text-slate-700 border border-slate-200 rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                              />
                            </div>
                            <div className="space-y-1">
                              <div className="flex justify-between items-center">
                                <label className="text-[10px] font-bold text-slate-500 uppercase">Progres (%)</label>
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
                                className="w-full mt-2 accent-indigo-600"
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Opis ciljeva faze</label>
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
                            <label className="text-[10px] font-bold text-slate-500 uppercase block">Aktivni Tokovi Rada (Streams)</label>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                              {['Dizajn', 'Backend', 'Frontend', 'DevOps'].map(stream => {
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
                                      className="w-3.5 h-3.5 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                                    />
                                    {stream}
                                  </label>
                                );
                              })}
                            </div>
                          </div>

                          {/* Milestones checklist builder */}
                          <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase block">Ključni Milestones</label>
                            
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
                                      title="Obriši milestone"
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
                                placeholder="Novi milestone naziv..."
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
                                Dodaj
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
                  Otkaži
                </button>
                <button
                  type="button"
                  onClick={handleSaveStrategic}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 px-5 rounded-xl shadow-md shadow-indigo-100 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Check size={14} />
                  Sačuvaj Strategiju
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
                      Upravljanje Članovima Tima
                    </h3>
                    <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      Projekat: {activeBoard?.name}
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
              <div className="p-6 overflow-y-auto space-y-5 flex-1">
                <div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Dodajte ili uklonite članove tima koji rade na ovom projektu. Članovi tima će se prikazati u gornjem desnom uglu aplikacije.
                  </p>
                </div>

                {/* Team members list */}
                <div className="space-y-2.5">
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Trenutni članovi ({editMembers.length})</h4>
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
                                title: 'Ukloni člana tima',
                                message: `Da li ste sigurni da želite da uklonite člana tima "${member.name}" sa ovog projekta?`,
                                confirmText: 'Ukloni člana',
                                isDestructive: true,
                                onConfirm: () => {
                                  setEditMembers(editMembers.filter(m => m.id !== member.id));
                                }
                              });
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                            title="Ukloni člana"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      <Users size={24} className="text-slate-300 mx-auto mb-1.5" />
                      <p className="text-xs text-slate-400 font-medium italic">Nema definisanih članova tima.</p>
                    </div>
                  )}
                </div>

                {/* Add new member form */}
                <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100/80 space-y-3.5">
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Dodaj novog člana</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Ime i Prezime</label>
                      <input
                        type="text"
                        value={newMemberName}
                        onChange={(e) => setNewMemberName(e.target.value)}
                        placeholder="Npr. Slaviša G."
                        className="w-full text-xs text-slate-700 border border-slate-200 bg-white rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Uloga / Pozicija</label>
                      <input
                        type="text"
                        value={newMemberRole}
                        onChange={(e) => setNewMemberRole(e.target.value)}
                        placeholder="Npr. UI/UX Dizajner"
                        className="w-full text-xs text-slate-700 border border-slate-200 bg-white rounded-lg px-2.5 py-1.5 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newMemberName.trim()) return;
                      const name = newMemberName.trim();
                      const role = newMemberRole.trim() || 'Član tima';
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
                    Dodaj u listu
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
                  Otkaži
                </button>
                <button
                  type="button"
                  onClick={handleSaveMembers}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 px-5 rounded-xl shadow-md shadow-indigo-100 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Check size={14} />
                  Sačuvaj Članove
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
