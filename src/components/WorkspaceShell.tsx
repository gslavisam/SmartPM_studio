import React, { useState, useEffect, useMemo, useCallback, FormEvent } from 'react';
import {
  RotateCw,
  FileText,
  Trello,
  BarChart3,
  Plus,
  Bell,
  Wrench,
  HelpCircle,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  FolderPlus,
  X,
  Menu,
  AlertTriangle
} from 'lucide-react';
import {
  Project as ProjectType,
  Board as BoardType,
  Column as ColumnType,
  Card as CardType,
  Subtask,
  TeamMember,
  P3Workspace,
  P3Perspective,
  P3DocumentKey,
  P3ActivityStatus,
  P3ProjectDescription,
  P3DeliverableNode,
  P3FollowUpItem,
  P3BenefitsEvaluation,
  P3Role,
  P3OrganizationType
} from '../types.ts';
import { P3LinkedTarget, P3AiActionType } from '../data/p3Methodology.ts';
import { P3CycleMapView } from './p3/P3CycleMapView.tsx';
import { P3CoreDocumentsView } from './p3/P3CoreDocumentsView.tsx';
import { DeliveryBoardView } from './p3/DeliveryBoardView.tsx';
import { P3ReportsCommsView } from './p3/P3ReportsCommsView.tsx';
import { QuickFollowUpModal } from './p3/QuickFollowUpModal.tsx';
import { ToolsDrawer } from './p3/ToolsDrawer.tsx';
import { BulkImportModal } from './p3/BulkImportModal.tsx';
import CardModal from './CardModal.tsx';
import SpecDevModal from './SpecDevModal.tsx';
import { PmoAiToolkitModal } from './PmoAiToolkitModal.tsx';
import { ProgramOverview } from './ProgramOverview.tsx';
import NotificationPanel from './NotificationPanel.tsx';
import { HelpModal } from './HelpModal.tsx';

type PrimaryView = 'cycle' | 'documents' | 'board' | 'reports';

const DEFAULT_MEMBERS: TeamMember[] = [
  { id: 'm1', name: 'Slaviša G.', role: 'Project Manager', p3Role: 'Project Manager', organizationType: 'Internal', initials: 'SG', color: 'bg-indigo-600' },
  { id: 'm2', name: 'Milica K.', role: 'Backend Developer', p3Role: 'Team Member', organizationType: 'Internal', initials: 'MK', color: 'bg-emerald-500' },
  { id: 'm3', name: 'Ana S.', role: 'UI/UX Designer', p3Role: 'Team Member', organizationType: 'Internal', initials: 'AS', color: 'bg-amber-500' },
  { id: 'm4', name: 'Marko P.', role: 'Tech Lead / Architect', p3Role: 'Team Leader', organizationType: 'Internal', initials: 'MP', color: 'bg-blue-600' },
  { id: 'm5', name: 'Jelena N.', role: 'QA Engineer', p3Role: 'Team Member', organizationType: 'Customer', initials: 'JN', color: 'bg-rose-500' },
  { id: 'm6', name: 'Nikola I.', role: 'DevOps Engineer', p3Role: 'Supplier PM', organizationType: 'Supplier', initials: 'NI', color: 'bg-purple-600' }
];

export default function WorkspaceShell() {
  // Core Navigation & Shell States
  const [activeView, setActiveView] = useState<PrimaryView>('cycle');
  const [activeDoc, setActiveDoc] = useState<P3DocumentKey>('description');
  const [perspective, setPerspective] = useState<P3Perspective>('All');
  const [isRailCollapsed, setIsRailCollapsed] = useState(false);
  const [isMobileRailOpen, setIsMobileRailOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('smartpm_theme') === 'dark';
    } catch {
      return false;
    }
  });

  // Workspace Data States
  const [projects, setProjects] = useState<ProjectType[]>([]);
  const [allBoards, setAllBoards] = useState<BoardType[]>([]);
  const [allColumns, setAllColumns] = useState<ColumnType[]>([]);
  const [allCards, setAllCards] = useState<CardType[]>([]);
  const [allSubtasks, setAllSubtasks] = useState<Subtask[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedBoardId, setSelectedBoardId] = useState<string>('');
  const [p3Workspace, setP3Workspace] = useState<P3Workspace | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  // Project Creation UI
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');

  // AI States
  const [aiLoadingCode, setAiLoadingCode] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [forecastReport, setForecastReport] = useState<{
    headline: string;
    healthSignal: string;
    timeAndCostForecast: string;
    keyAchievements: string[];
    deviationsAndRecovery: string[];
    nextCycleFocus: string[];
  } | null>(null);
  const [commDraft, setCommDraft] = useState<{
    subject: string;
    achievements: string;
    message: string;
  } | null>(null);

  // Drawers & Modals
  const [isQuickFollowUpOpen, setIsQuickFollowUpOpen] = useState(false);
  const [isToolsOpen, setIsToolsOpen] = useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [isSpecDevOpen, setIsSpecDevOpen] = useState(false);
  const [isPmoAiOpen, setIsPmoAiOpen] = useState(false);
  const [isProgramPortfolioOpen, setIsProgramPortfolioOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [activeCard, setActiveCard] = useState<CardType | null>(null);

  // Confirmation Dialog
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    isDestructive?: boolean;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  // Theme sync
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('smartpm_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  // Load unified workspace data
  const refreshWorkspaceData = useCallback(async (preferredProjectId?: string, preferredBoardId?: string) => {
    try {
      const res = await fetch('/api/workspace-data');
      if (!res.ok) return;
      const data = await res.json();
      const loadedProjects: ProjectType[] = data.projects || [];
      const loadedBoards: BoardType[] = data.boards || [];
      setProjects(loadedProjects);
      setAllBoards(loadedBoards);
      setAllColumns(data.columns || []);
      setAllCards(data.cards || []);
      setAllSubtasks(data.subtasks || []);

      const targetProjId =
        preferredProjectId && loadedProjects.some(p => p.id === preferredProjectId)
          ? preferredProjectId
          : selectedProjectId && loadedProjects.some(p => p.id === selectedProjectId)
          ? selectedProjectId
          : loadedProjects[0]?.id || '';

      setSelectedProjectId(targetProjId);

      const projBoards = loadedBoards.filter(b => b.projectId === targetProjId);
      const targetBoardId =
        preferredBoardId && projBoards.some(b => b.id === preferredBoardId)
          ? preferredBoardId
          : selectedBoardId && projBoards.some(b => b.id === selectedBoardId)
          ? selectedBoardId
          : projBoards[0]?.id || '';

      setSelectedBoardId(targetBoardId);
    } catch (err) {
      console.error('Error refreshing workspace data:', err);
    } finally {
      setIsBootstrapping(false);
    }
  }, [selectedProjectId, selectedBoardId]);

  useEffect(() => {
    refreshWorkspaceData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load P3.express methodology state for active project
  const fetchP3Workspace = useCallback(async (projectId: string) => {
    if (!projectId) return;
    try {
      const res = await fetch(`/api/p3/${projectId}`);
      if (res.ok) {
        const ws: P3Workspace = await res.json();
        setP3Workspace(ws);
      }
    } catch (err) {
      console.error('Error fetching P3 workspace:', err);
    }
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      setForecastReport(null);
      setCommDraft(null);
      setAiError(null);
      fetchP3Workspace(selectedProjectId);
    }
  }, [selectedProjectId, fetchP3Workspace]);

  // Derived project-scoped slices
  const activeProject = useMemo(
    () => projects.find(p => p.id === selectedProjectId) || projects[0] || null,
    [projects, selectedProjectId]
  );

  const projectBoards = useMemo(
    () => allBoards.filter(b => b.projectId === selectedProjectId),
    [allBoards, selectedProjectId]
  );

  const activeBoard = useMemo(
    () => projectBoards.find(b => b.id === selectedBoardId) || projectBoards[0] || null,
    [projectBoards, selectedBoardId]
  );

  const boardColumns = useMemo(
    () =>
      allColumns
        .filter(c => c.boardId === (activeBoard?.id || ''))
        .sort((a, b) => a.position - b.position),
    [allColumns, activeBoard?.id]
  );

  const boardColIds = useMemo(() => new Set(boardColumns.map(c => c.id)), [boardColumns]);

  const boardCards = useMemo(
    () =>
      allCards
        .filter(c => boardColIds.has(c.columnId))
        .sort((a, b) => a.position - b.position),
    [allCards, boardColIds]
  );

  const projectColIds = useMemo(() => {
    const bIds = new Set(projectBoards.map(b => b.id));
    return new Set(allColumns.filter(c => bIds.has(c.boardId)).map(c => c.id));
  }, [projectBoards, allColumns]);

  const projectCards = useMemo(
    () => allCards.filter(c => projectColIds.has(c.columnId)),
    [allCards, projectColIds]
  );

  const projectColumns = useMemo(() => {
    const bIds = new Set(projectBoards.map(b => b.id));
    return allColumns.filter(c => bIds.has(c.boardId));
  }, [projectBoards, allColumns]);

  const members: TeamMember[] = useMemo(() => {
    if (activeBoard?.members && activeBoard.members.length > 0) {
      return activeBoard.members;
    }
    return DEFAULT_MEMBERS;
  }, [activeBoard]);

  // Project switching
  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    const firstBoard = allBoards.find(b => b.projectId === projectId);
    setSelectedBoardId(firstBoard?.id || '');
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
        setNewProjectName('');
        setIsCreatingProject(false);
        await refreshWorkspaceData(data.project?.id, data.board?.id);
      }
    } catch (err) {
      console.error('Error creating project:', err);
    }
  };

  // Board / Column / Card CRUD
  const handleCreateBoard = async (name: string) => {
    if (!selectedProjectId) return;
    const res = await fetch('/api/boards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, projectId: selectedProjectId, template: 'kanban' })
    });
    if (res.ok) {
      const created: BoardType = await res.json();
      await refreshWorkspaceData(selectedProjectId, created.id);
    }
  };

  const handleAddColumn = async (name: string) => {
    if (!activeBoard) return;
    const res = await fetch('/api/columns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ boardId: activeBoard.id, name })
    });
    if (res.ok) {
      await refreshWorkspaceData();
    }
  };

  const handleRenameColumn = async (columnId: string, name: string) => {
    const res = await fetch(`/api/columns/${columnId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name })
    });
    if (res.ok) {
      setAllColumns(prev => prev.map(c => (c.id === columnId ? { ...c, name } : c)));
    }
  };

  const handleDeleteColumn = async (columnId: string) => {
    const col = boardColumns.find(c => c.id === columnId);
    setConfirmModal({
      isOpen: true,
      title: 'Delete column',
      message: `Delete "${col?.name || 'Column'}" and all its cards? This cannot be undone.`,
      confirmText: 'Delete column',
      isDestructive: true,
      onConfirm: async () => {
        const res = await fetch(`/api/columns/${columnId}`, { method: 'DELETE' });
        if (res.ok) {
          setAllColumns(prev => prev.filter(c => c.id !== columnId));
          setAllCards(prev => prev.filter(c => c.columnId !== columnId));
        }
      }
    });
  };

  const handleAddCard = async (columnId: string, title: string) => {
    const res = await fetch('/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ columnId, title })
    });
    if (res.ok) {
      const created: CardType = await res.json();
      setAllCards(prev => [...prev, created]);
    }
  };

  const handleUpdateCard = async (cardId: string, updates: Partial<CardType>) => {
    const res = await fetch(`/api/cards/${cardId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (res.ok) {
      const updated: CardType = await res.json();
      setAllCards(prev => prev.map(c => (c.id === cardId ? updated : c)));
      if (activeCard && activeCard.id === cardId) {
        setActiveCard(updated);
      }
    }
  };

  const handleMoveCard = async (cardId: string, destColumnId: string) => {
    const moved = allCards.find(c => c.id === cardId);
    if (!moved) return;

    setAllCards(prev => prev.map(c => (c.id === cardId ? { ...c, columnId: destColumnId } : c)));
    try {
      await fetch(`/api/cards/${cardId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ columnId: destColumnId })
      });
    } catch {
      await refreshWorkspaceData();
    }
  };

  const handleDeleteCard = async (cardId: string) => {
    const res = await fetch(`/api/cards/${cardId}`, { method: 'DELETE' });
    if (res.ok) {
      setAllCards(prev => prev.filter(c => c.id !== cardId));
      if (activeCard?.id === cardId) setActiveCard(null);
    }
  };

  const handleMoveCardToBoard = async (cardId: string, targetBoardId: string, targetColumnId: string) => {
    const res = await fetch(`/api/cards/${cardId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ columnId: targetColumnId })
    });
    if (res.ok) {
      await refreshWorkspaceData(selectedProjectId, targetBoardId);
      setActiveCard(null);
    }
  };

  // Team Member & P3 Roles management
  const handleAddMember = async (payload: {
    name: string;
    role: string;
    p3Role: P3Role;
    organizationType: P3OrganizationType;
  }) => {
    if (!activeBoard) return;
    const res = await fetch(`/api/boards/${activeBoard.id}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      await refreshWorkspaceData();
    }
  };

  const handleUpdateMemberRole = async (
    memberId: string,
    p3Role: P3Role,
    organizationType: P3OrganizationType
  ) => {
    if (!activeBoard) return;
    const updatedMembers = members.map(m =>
      m.id === memberId ? { ...m, p3Role, organizationType } : m
    );
    const res = await fetch(`/api/boards/${activeBoard.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ members: updatedMembers })
    });
    if (res.ok) {
      const updatedBoard: BoardType = await res.json();
      setAllBoards(prev => prev.map(b => (b.id === updatedBoard.id ? updatedBoard : b)));
    }
  };

  const handleTriggerWebhook = async (payload: {
    cardId: string;
    eventType: string;
    branch: string;
    commitMessage: string;
  }) => {
    const res = await fetch('/api/integrations/webhook', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        author: 'CI/CD Pipeline'
      })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Webhook simulation failed.');
    }
    await refreshWorkspaceData();
    return `Card moved to "${data.newColumnTitle || 'updated column'}" (${payload.eventType}).`;
  };

  // P3.express Workspace Mutation Handlers
  const handleUpdateActivity = async (
    code: string,
    updates: {
      status?: P3ActivityStatus;
      notes?: string;
      checklistDone?: number[];
      gateDecision?: 'pending' | 'go' | 'no_go';
      gateReason?: string;
    }
  ) => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/activity/${code}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (res.ok) {
      const ws: P3Workspace = await res.json();
      setP3Workspace(ws);
    }
  };

  const handleAdvanceCycle = async (cycleType: 'weekly' | 'monthly') => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/cycle/advance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cycleType })
    });
    if (res.ok) {
      const ws: P3Workspace = await res.json();
      setP3Workspace(ws);
    }
  };

  const handleSaveDescription = async (desc: P3ProjectDescription) => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/description`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(desc)
    });
    if (res.ok) {
      const ws: P3Workspace = await res.json();
      setP3Workspace(ws);
    }
  };

  const handleAddDeliverable = async (payload: Partial<P3DeliverableNode>) => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/deliverables`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      const data = await res.json();
      setP3Workspace(data.workspace || data);
    }
  };

  const handleUpdateDeliverable = async (id: string, updates: Partial<P3DeliverableNode>) => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/deliverables/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (res.ok) {
      const data = await res.json();
      setP3Workspace(data.workspace || data);
    }
  };

  const handleDeleteDeliverable = async (id: string) => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/deliverables/${id}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      const data = await res.json();
      setP3Workspace(data.workspace || data);
    }
  };

  const handleSyncDeliverablesFromCards = async () => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/deliverables/sync-from-cards`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    if (res.ok) {
      const data = await res.json();
      setP3Workspace(data.workspace || data);
    }
  };

  const handleCreateFollowUp = async (payload: {
    type: 'Risk' | 'Issue' | 'Change Request' | 'Improvement';
    title: string;
    eventDescription: string;
    actionableResponse: string;
    custodianId: string | null;
    thresholdDate: string | null;
    severity: 'Low' | 'Medium' | 'High';
    escalateToSponsor: boolean;
    sourceActivity: string;
  }) => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/followup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || 'Failed to record follow-up item');
    }
    const data = await res.json();
    setP3Workspace(data.workspace || data);
  };

  const handleUpdateFollowUp = async (id: string, updates: Partial<P3FollowUpItem>) => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/followup/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (res.ok) {
      const ws: P3Workspace = await res.json();
      setP3Workspace(ws);
    }
  };

  const handleDeleteFollowUp = async (id: string) => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/followup/${id}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      const ws: P3Workspace = await res.json();
      setP3Workspace(ws);
    }
  };

  const handleAddPeerReview = async (payload: {
    gateCode: 'A07' | 'B02' | 'F03';
    reviewerName: string;
    score: number;
    rootCauseNotes: string;
  }) => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/health/peer-review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      const ws: P3Workspace = await res.json();
      setP3Workspace(ws);
    }
  };

  const handleSubmitSatisfaction = async (payload: {
    surveyType: 'Monthly (E01)' | 'Final (F02)';
    alignmentScore: number;
    communicationScore: number;
    progressScore: number;
    feedbackNote: string;
  }) => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/health/satisfaction`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      const ws: P3Workspace = await res.json();
      setP3Workspace(ws);
    }
  };

  const handlePublishCommunication = async (payload: {
    activityCode: 'A10' | 'B05' | 'C04' | 'E03' | 'F06' | 'G03';
    audience: string;
    subject: string;
    achievements: string;
    message: string;
    senderRole: string;
  }) => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/communications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      const ws: P3Workspace = await res.json();
      setP3Workspace(ws);
    }
  };

  const handleSaveBenefits = async (payload: P3BenefitsEvaluation) => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/benefits`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      const ws: P3Workspace = await res.json();
      setP3Workspace(ws);
    }
  };

  const handleCreateArchive = async () => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/p3/${selectedProjectId}/archive`, {
      method: 'POST'
    });
    if (res.ok) {
      const ws: P3Workspace = await res.json();
      setP3Workspace(ws);
    }
  };

  // Embedded P3.express Gemini 4 AI Assistant
  const handleRunAiAssist = async (
    actionType: NonNullable<P3AiActionType>,
    activityCode: string,
    userNotes?: string
  ) => {
    if (!selectedProjectId || !p3Workspace) return;
    setAiLoadingCode(activityCode);
    setAiError(null);

    try {
      const res = await fetch(`/api/p3/${selectedProjectId}/ai/assist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionType, activityCode, userNotes })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI assist request failed.');
      }
      const result = data.result;

      if (actionType === 'draft_description' && result) {
        await handleSaveDescription({
          ...p3Workspace.projectDescription,
          purposeAndBenefits: result.purposeAndBenefits || p3Workspace.projectDescription.purposeAndBenefits,
          expectedCost: result.expectedCost || p3Workspace.projectDescription.expectedCost,
          expectedDuration: result.expectedDuration || p3Workspace.projectDescription.expectedDuration,
          requirementsAndQuality: result.requirementsAndQuality || p3Workspace.projectDescription.requirementsAndQuality,
          inScope: result.inScope || p3Workspace.projectDescription.inScope,
          outOfScope: result.outOfScope || p3Workspace.projectDescription.outOfScope
        });
        setActiveView('documents');
        setActiveDoc('description');
      } else if (actionType === 'generate_deliverables' && Array.isArray(result?.deliverables)) {
        for (const d of result.deliverables) {
          await handleAddDeliverable({
            title: d.title,
            description: d.description,
            priority: d.priority || 'P1',
            cycleTag: d.cycleTag || `Cycle ${p3Workspace.currentCycleNumber}`,
            custodianId: members[0]?.id || null
          });
        }
        setActiveView('documents');
        setActiveDoc('deliverables');
      } else if (actionType === 'suggest_followup' && Array.isArray(result?.items)) {
        for (const item of result.items) {
          await handleCreateFollowUp({
            type: item.type || 'Risk',
            title: item.title,
            eventDescription: item.eventDescription || '',
            actionableResponse: item.actionableResponse || '',
            custodianId: members[0]?.id || null,
            thresholdDate: null,
            severity: item.severity || 'Medium',
            escalateToSponsor: Boolean(item.escalateToSponsor),
            sourceActivity: activityCode || 'D01'
          });
        }
        setActiveView('documents');
        setActiveDoc('followup');
      } else if (actionType === 'synthesize_lessons' && Array.isArray(result?.improvements)) {
        for (const imp of result.improvements) {
          await handleCreateFollowUp({
            type: 'Improvement',
            title: imp.title,
            eventDescription: imp.eventDescription || '',
            actionableResponse: imp.actionableResponse || '',
            custodianId: members[0]?.id || null,
            thresholdDate: null,
            severity: imp.severity || 'Low',
            escalateToSponsor: false,
            sourceActivity: 'E02'
          });
        }
        setActiveView('documents');
        setActiveDoc('followup');
      } else if (actionType === 'generate_forecast' && result) {
        setForecastReport(result);
        setActiveView('reports');
      } else if (actionType === 'draft_communication' && result) {
        setCommDraft({
          subject: result.subject || '',
          achievements: result.achievements || '',
          message: result.message || ''
        });
        setActiveView('reports');
      }
    } catch (err: any) {
      setAiError(err?.message || 'AI assistant failed to complete the request.');
    } finally {
      setAiLoadingCode(null);
    }
  };

  // Navigate from P3 Activity Inspector directly to linked workspace module
  const handleNavigateTarget = (target: P3LinkedTarget) => {
    if (!target) return;
    if (target === 'description' || target === 'deliverables' || target === 'followup' || target === 'health') {
      setActiveView('documents');
      setActiveDoc(target);
    } else if (target === 'board') {
      setActiveView('board');
    } else if (target === 'comms' || target === 'benefits') {
      setActiveView('reports');
    } else if (target === 'team') {
      setIsToolsOpen(true);
    }
  };

  const navItems: { id: PrimaryView; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
    { id: 'cycle', label: 'Cycle Map', icon: RotateCw },
    { id: 'documents', label: '4 Documents', icon: FileText },
    { id: 'board', label: 'Delivery Board', icon: Trello },
    { id: 'reports', label: 'Reports & Comms', icon: BarChart3 }
  ];

  const activeViewLabel = navItems.find(n => n.id === activeView)?.label || 'Workspace';

  const perspectives: P3Perspective[] = ['All', 'Sponsor', 'PM', 'Team Lead', 'Custodian'];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Mobile Rail Backdrop */}
      {isMobileRailOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setIsMobileRailOpen(false)}
        />
      )}

      {/* Left Navigation Rail (256px expanded / 64px collapsed) */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 flex flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-all duration-200 shrink-0 ${
          isRailCollapsed ? 'lg:w-16' : 'lg:w-64'
        } ${isMobileRailOpen ? 'w-64 translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Rail Top Brand */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-[var(--border-hairline)] shrink-0">
          {!isRailCollapsed && (
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-base font-bold tracking-tight font-display text-[var(--text-primary)]">
                SmartPM
              </span>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">P3.express</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setIsRailCollapsed(!isRailCollapsed)}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            title={isRailCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label="Toggle sidebar"
          >
            {isRailCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
          <button
            type="button"
            onClick={() => setIsMobileRailOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        {/* Project Selector & Role Perspective */}
        {!isRailCollapsed && (
          <div className="p-4 border-b border-[var(--border-hairline)] space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-medium text-[var(--text-muted)]">Project</label>
                <button
                  type="button"
                  onClick={() => setIsCreatingProject(!isCreatingProject)}
                  className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <FolderPlus size={11} />
                  <span>New</span>
                </button>
              </div>
              {isCreatingProject ? (
                <form onSubmit={handleCreateProject} className="space-y-1.5">
                  <input
                    type="text"
                    value={newProjectName}
                    onChange={e => setNewProjectName(e.target.value)}
                    placeholder="Project name..."
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    autoFocus
                  />
                  <div className="flex gap-1.5">
                    <button
                      type="submit"
                      className="px-2.5 py-1 text-xs font-medium rounded-md bg-indigo-600 text-white cursor-pointer"
                    >
                      Create
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCreatingProject(false)}
                      className="px-2 py-1 text-xs text-[var(--text-muted)] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <select
                  aria-label="Active Project"
                  value={selectedProjectId}
                  onChange={e => handleSelectProject(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1.5">
                Perspective Filter
              </label>
              <select
                aria-label="Role Perspective"
                value={perspective}
                onChange={e => setPerspective(e.target.value as P3Perspective)}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-[var(--bg-canvas)] text-[var(--text-primary)]"
              >
                {perspectives.map(p => (
                  <option key={p} value={p}>
                    {p === 'All' ? 'All Roles' : p}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Primary 4 Views Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Primary workspace views">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveView(item.id);
                  setIsMobileRailOpen(false);
                }}
                title={item.label}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                } ${isRailCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon size={17} className="shrink-0" />
                {!isRailCollapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Rail Bottom Utilities */}
        <div className="p-3 border-t border-[var(--border-hairline)] space-y-1 shrink-0">
          <button
            type="button"
            onClick={() => setIsToolsOpen(true)}
            title="Workspace Tools & P3 Roles"
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap ${
              isRailCollapsed ? 'justify-center px-0' : ''
            }`}
          >
            <Wrench size={15} className="shrink-0" />
            {!isRailCollapsed && <span>Tools & Roles</span>}
          </button>

          <button
            type="button"
            onClick={() => setIsHelpOpen(true)}
            title="P3.express & SmartPM Guide"
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap ${
              isRailCollapsed ? 'justify-center px-0' : ''
            }`}
          >
            <HelpCircle size={15} className="shrink-0" />
            {!isRailCollapsed && <span>User Guide</span>}
          </button>

          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap ${
              isRailCollapsed ? 'justify-center px-0' : ''
            }`}
          >
            {darkMode ? <Sun size={15} className="shrink-0" /> : <Moon size={15} className="shrink-0" />}
            {!isRailCollapsed && <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* 3-Zone Top Header Bar */}
        <header className="h-14 px-4 lg:px-6 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-4 shrink-0">
          {/* Zone 1: Left Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileRailOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <div className="flex items-center gap-2 text-sm truncate whitespace-nowrap">
              <span className="font-semibold text-[var(--text-primary)] font-display truncate">
                {activeProject?.name || 'SmartPM'}
              </span>
              <span className="text-[var(--text-muted)]" aria-hidden="true">/</span>
              <span className="text-[var(--text-secondary)] truncate">{activeViewLabel}</span>
            </div>
          </div>

          {/* Zone 2: Center Clean Active Cycle Indicator */}
          <div className="hidden md:flex items-center text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap shrink-0 tabular-nums">
            {p3Workspace?.currentCycleLabel || 'Cycle 1 · Setup'}
          </div>

          {/* Zone 3: Right Single Primary CTA (+ Follow-Up) & Notifications */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsQuickFollowUpOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Plus size={14} />
              <span>Follow-Up</span>
            </button>

            <button
              type="button"
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell size={16} />
            </button>
          </div>
        </header>

        {/* Primary View Surface */}
        <main className="flex-1 overflow-y-auto px-4 lg:px-8 py-6">
          <div className="max-w-7xl mx-auto h-full">
            {isBootstrapping || !p3Workspace ? (
              <div className="py-20 text-center text-sm text-[var(--text-muted)]">
                Loading P3.express workspace...
              </div>
            ) : (
              <>
                {activeView === 'cycle' && (
                  <P3CycleMapView
                    workspace={p3Workspace}
                    projectName={activeProject?.name || 'Project'}
                    perspective={perspective}
                    members={members}
                    onUpdateActivity={handleUpdateActivity}
                    onAdvanceCycle={handleAdvanceCycle}
                    onNavigateTarget={handleNavigateTarget}
                    onRunAiAssist={handleRunAiAssist}
                    aiLoadingCode={aiLoadingCode}
                    aiError={aiError}
                  />
                )}

                {activeView === 'documents' && (
                  <P3CoreDocumentsView
                    workspace={p3Workspace}
                    activeDoc={activeDoc}
                    onSelectDoc={setActiveDoc}
                    members={members}
                    cards={projectCards}
                    perspective={perspective}
                    onSaveDescription={handleSaveDescription}
                    onAddDeliverable={handleAddDeliverable}
                    onUpdateDeliverable={handleUpdateDeliverable}
                    onDeleteDeliverable={handleDeleteDeliverable}
                    onSyncDeliverablesFromCards={handleSyncDeliverablesFromCards}
                    onOpenQuickFollowUp={() => setIsQuickFollowUpOpen(true)}
                    onUpdateFollowUp={handleUpdateFollowUp}
                    onDeleteFollowUp={handleDeleteFollowUp}
                    onAddPeerReview={handleAddPeerReview}
                    onSubmitSatisfaction={handleSubmitSatisfaction}
                    onRunAiAssist={handleRunAiAssist}
                    aiLoadingCode={aiLoadingCode}
                    aiError={aiError}
                  />
                )}

                {activeView === 'board' && (
                  <DeliveryBoardView
                    boards={projectBoards}
                    selectedBoardId={activeBoard?.id || ''}
                    onSelectBoard={setSelectedBoardId}
                    onCreateBoard={handleCreateBoard}
                    columns={boardColumns}
                    cards={boardCards}
                    subtasks={allSubtasks}
                    members={members}
                    onAddColumn={handleAddColumn}
                    onRenameColumn={handleRenameColumn}
                    onDeleteColumn={handleDeleteColumn}
                    onAddCard={handleAddCard}
                    onUpdateCard={handleUpdateCard}
                    onMoveCard={handleMoveCard}
                    onDeleteCard={handleDeleteCard}
                    onOpenCardDetails={setActiveCard}
                    onOpenBulkImport={() => setIsBulkImportOpen(true)}
                  />
                )}

                {activeView === 'reports' && (
                  <P3ReportsCommsView
                    workspace={p3Workspace}
                    projectName={activeProject?.name || 'Project'}
                    cards={projectCards}
                    columns={projectColumns}
                    forecastReport={forecastReport}
                    commDraft={commDraft}
                    onGenerateForecast={() => handleRunAiAssist('generate_forecast', 'C01')}
                    onDraftCommAi={code => handleRunAiAssist('draft_communication', code)}
                    onPublishCommunication={handlePublishCommunication}
                    onSaveBenefits={handleSaveBenefits}
                    onCreateArchive={handleCreateArchive}
                    aiLoadingCode={aiLoadingCode}
                    aiError={aiError}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {/* Persistent D01 Follow-Up Capture Modal */}
      <QuickFollowUpModal
        isOpen={isQuickFollowUpOpen}
        onClose={() => setIsQuickFollowUpOpen(false)}
        members={members}
        onSubmit={handleCreateFollowUp}
      />

      {/* Secondary Tools & P3 Roles Drawer */}
      <ToolsDrawer
        isOpen={isToolsOpen}
        onClose={() => setIsToolsOpen(false)}
        members={members}
        columns={boardColumns}
        cards={boardCards}
        onAddMember={handleAddMember}
        onUpdateMemberRole={handleUpdateMemberRole}
        onOpenBulkImport={() => setIsBulkImportOpen(true)}
        onOpenSpecDev={() => setIsSpecDevOpen(true)}
        onOpenPmoAi={() => setIsPmoAiOpen(true)}
        onOpenProgramPortfolio={() => setIsProgramPortfolioOpen(true)}
        onTriggerWebhook={handleTriggerWebhook}
      />

      {/* Bulk Task & Structured JSON Import Modal */}
      <BulkImportModal
        isOpen={isBulkImportOpen}
        onClose={() => setIsBulkImportOpen(false)}
        columns={boardColumns}
        onImportSuccess={async () => {
          await refreshWorkspaceData();
        }}
      />

      {/* Card Detail Modal */}
      {activeCard && (
        <CardModal
          card={activeCard}
          columnName={allColumns.find(c => c.id === activeCard.columnId)?.name || 'Column'}
          onClose={() => setActiveCard(null)}
          onUpdateCard={handleUpdateCard}
          onDeleteCard={handleDeleteCard}
          triggerConfirm={config => setConfirmModal({ ...config, isOpen: true })}
          members={members}
          phases={activeBoard?.phases || []}
          projectBoards={projectBoards}
          currentBoardId={activeBoard?.id || ''}
          onMoveCardToBoard={handleMoveCardToBoard}
        />
      )}

      {/* SpecDev Modal */}
      <SpecDevModal
        isOpen={isSpecDevOpen}
        onClose={() => setIsSpecDevOpen(false)}
        currentProjectId={selectedProjectId}
        projectName={activeProject?.name || 'Project'}
        currentBoardId={activeBoard?.id}
        boards={projectBoards}
        allCards={allCards}
        onRefreshCards={() => refreshWorkspaceData()}
        onSelectCard={card => {
          setIsSpecDevOpen(false);
          setActiveCard(card);
        }}
      />

      {/* PMO AI Toolkit Modal */}
      <PmoAiToolkitModal
        isOpen={isPmoAiOpen}
        onClose={() => setIsPmoAiOpen(false)}
        activeBoard={activeBoard}
        teamMembers={members}
        onRefreshBoard={() => refreshWorkspaceData()}
      />

      {/* Program Portfolio Overview Modal */}
      {isProgramPortfolioOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-semibold font-display text-slate-900 dark:text-slate-100">
                Program Portfolio Overview
              </h2>
              <button
                type="button"
                onClick={() => setIsProgramPortfolioOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close portfolio overview"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <ProgramOverview
                projects={projects}
                boards={allBoards}
                allCards={allCards}
                allColumns={allColumns}
                onSelectProject={pid => {
                  handleSelectProject(pid);
                  setIsProgramPortfolioOpen(false);
                }}
                onSelectBoard={bid => {
                  const b = allBoards.find(item => item.id === bid);
                  if (b) {
                    setSelectedProjectId(b.projectId);
                    setSelectedBoardId(b.id);
                    setActiveView('board');
                  }
                  setIsProgramPortfolioOpen(false);
                }}
                onOpenCardDetails={card => {
                  setIsProgramPortfolioOpen(false);
                  setActiveCard(card);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Notification Panel */}
      <NotificationPanel
        boardId={activeBoard?.id || ''}
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />

      {/* User Guide / Help Modal */}
      <HelpModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        onOpenSpecDev={() => setIsSpecDevOpen(true)}
        onOpenHub={() => setIsToolsOpen(true)}
        onOpenReport={() => setActiveView('reports')}
        onOpenPmoAi={() => setIsPmoAiOpen(true)}
      />

      {/* Confirmation Dialog (Replaces window.confirm) */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  confirmModal.isDestructive
                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
                    : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
                }`}
              >
                <AlertTriangle size={18} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-display">
                  {confirmModal.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {confirmModal.message}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                className="px-3.5 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {confirmModal.cancelText || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const fn = confirmModal.onConfirm;
                  setConfirmModal(prev => ({ ...prev, isOpen: false }));
                  fn();
                }}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg text-white cursor-pointer ${
                  confirmModal.isDestructive
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {confirmModal.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
