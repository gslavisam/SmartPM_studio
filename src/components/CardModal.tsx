import { useState, useEffect, FormEvent } from 'react';
import { Card, Subtask, AIExplanation, AIEvaluation, Comment, TeamMember, Board } from '../types.js';
import { X, CheckSquare, Plus, Trash2, Sparkles, AlertCircle, CheckCircle, Calendar, ShieldAlert, MessageSquare, Send, User, UserPlus, ArrowRightLeft, ChevronDown, Check, Layers } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface RaciMultiSelectProps {
  label: string;
  badgeLabel: string;
  badgeColor: string;
  selectedIds: string[];
  onChange: (newIds: string[]) => void;
  members: TeamMember[];
  placeholder?: string;
}

function RaciMultiSelectDropdown({
  label,
  badgeLabel,
  badgeColor,
  selectedIds,
  onChange,
  members,
  placeholder = 'Select members...'
}: RaciMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleMember = (memberId: string) => {
    const isSelected = selectedIds.includes(memberId);
    const newIds = isSelected
      ? selectedIds.filter(id => id !== memberId)
      : Array.from(new Set([...selectedIds, memberId]));
    onChange(newIds);
  };

  const uniqueSelectedIds = Array.from(new Set(selectedIds));
  const selectedMembers = uniqueSelectedIds
    .map(id => members.find(m => m.id === id) || DEFAULT_MEMBERS_FALLBACK.find(m => m.id === id))
    .filter((m): m is TeamMember => Boolean(m));

  return (
    <div className="space-y-1 relative">
      <div className="flex justify-between items-center">
        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{label}</span>
        <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${badgeColor}`}>
          {badgeLabel}
        </span>
      </div>

      {/* Multiselect Trigger Button */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="w-full min-h-[38px] text-xs text-left bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 pr-8 flex flex-wrap items-center gap-1 focus:outline-none focus:ring-1 focus:ring-blue-500 hover:border-indigo-300 dark:hover:border-slate-600 transition-colors cursor-pointer"
        >
          {selectedMembers.length === 0 ? (
            <span className="text-slate-400 dark:text-slate-500 italic text-[11px] px-1">
              {placeholder}
            </span>
          ) : (
            selectedMembers.map(m => (
              <span
                key={m.id}
                className="inline-flex items-center gap-1 bg-indigo-50 dark:bg-indigo-950/80 text-indigo-900 dark:text-indigo-200 text-[10px] font-semibold px-2 py-0.5 rounded-md border border-indigo-200/80 dark:border-indigo-800"
              >
                <span>{m.name}</span>
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleMember(m.id);
                  }}
                  className="hover:text-rose-600 dark:hover:text-rose-400 font-bold ml-0.5 cursor-pointer text-[12px]"
                >
                  ×
                </span>
              </span>
            ))
          )}

          <div className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 flex items-center gap-1">
            {selectedIds.length > 0 && (
              <span className="text-[9px] font-mono font-bold bg-indigo-600 text-white px-1.5 py-0.5 rounded-full">
                {selectedIds.length}
              </span>
            )}
            <ChevronDown size={14} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
          </div>
        </button>

        {/* Dropdown Menu Overlay */}
        <AnimatePresence>
          {isOpen && (
            <>
              {/* Backdrop for closing dropdown when clicking outside */}
              <div 
                className="fixed inset-0 z-20" 
                onClick={() => setIsOpen(false)} 
              />

              <motion.div
                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                className="absolute z-30 left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-indigo-100 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden max-h-52 overflow-y-auto p-1.5 space-y-0.5"
              >
                {/* Header with Quick Actions */}
                <div className="flex justify-between items-center px-2 py-1 border-b border-slate-100 dark:border-slate-700 text-[10px] mb-1">
                  <span className="font-bold text-slate-400 uppercase font-mono tracking-wider">Multiple Selection</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onChange(members.map(m => m.id))}
                      className="text-indigo-600 dark:text-indigo-400 hover:underline font-bold"
                    >
                      Select all
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => onChange([])}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-semibold"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Member Items */}
                {members.length === 0 ? (
                  <div className="p-2 text-[10px] text-slate-400 italic text-center">No team members</div>
                ) : (
                  members.map((m) => {
                    const checked = selectedIds.includes(m.id);
                    return (
                      <div
                        key={m.id}
                        onClick={() => toggleMember(m.id)}
                        className={`flex items-center justify-between p-1.5 rounded-lg text-xs cursor-pointer select-none transition-colors ${
                          checked 
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-200 font-semibold' 
                            : 'hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <div className={`w-5 h-5 rounded-full ${m.color || 'bg-slate-500'} text-white text-[8px] font-bold flex items-center justify-center shrink-0`}>
                            {m.initials}
                          </div>
                          <span className="truncate">{m.name} <span className="text-[10px] text-slate-400 font-normal">({m.role})</span></span>
                        </div>
                        {checked && <Check size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0 ml-1" />}
                      </div>
                    );
                  })
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const DEFAULT_MEMBERS_FALLBACK: TeamMember[] = [
  { id: 'm1', name: 'Slaviša G.', role: 'Project Manager', initials: 'SG', color: 'bg-indigo-600' },
  { id: 'm2', name: 'Milica K.', role: 'Backend Developer', initials: 'MK', color: 'bg-emerald-500' },
  { id: 'm3', name: 'Ana S.', role: 'UI/UX Designer', initials: 'AS', color: 'bg-amber-500' },
  { id: 'm4', name: 'Marko P.', role: 'Tech Lead / Architect', initials: 'MP', color: 'bg-blue-600' },
  { id: 'm5', name: 'Jelena N.', role: 'QA Engineer', initials: 'JN', color: 'bg-rose-500' },
  { id: 'm6', name: 'Nikola I.', role: 'DevOps Engineer', initials: 'NI', color: 'bg-purple-600' }
];

const SUBTASKS_BACKUP_KEY = 'smartpm_subtasks_backup_v1';

function updateLocalSubtaskBackup(subtask: Subtask | { id: string }, action: 'add' | 'update' | 'delete') {
  try {
    const raw = localStorage.getItem(SUBTASKS_BACKUP_KEY);
    let list: any[] = raw ? JSON.parse(raw) : [];
    if (action === 'delete') {
      list = list.filter((s: any) => s.id !== subtask.id);
    } else if (action === 'update') {
      list = list.map((s: any) => s.id === subtask.id ? { ...s, ...subtask } : s);
    } else if (action === 'add') {
      if (!list.some((s: any) => s.id === (subtask as any).id)) {
        list.push(subtask);
      }
    }
    localStorage.setItem(SUBTASKS_BACKUP_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn('LocalStorage backup sync warning:', e);
  }
}

interface CardModalProps {
  card: Card;
  columnName: string;
  onClose: () => void;
  onUpdateCard: (cardId: string, updates: Partial<Card>) => Promise<void>;
  onDeleteCard: (cardId: string) => Promise<void>;
  triggerConfirm: (config: {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    isDestructive?: boolean;
    onConfirm: () => void;
  }) => void;
  members?: TeamMember[];
  phases?: any[];
  projectBoards?: Board[];
  currentBoardId?: string;
  onMoveCardToBoard?: (cardId: string, targetBoardId: string, targetColumnId: string) => Promise<void>;
}

export default function CardModal({
  card,
  columnName,
  onClose,
  onUpdateCard,
  onDeleteCard,
  triggerConfirm,
  members = [],
  phases = [],
  projectBoards = [],
  currentBoardId = '',
  onMoveCardToBoard
}: CardModalProps) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [storyPoints, setStoryPoints] = useState<number | ''>(card.storyPoints || '');
  const [difficulty, setDifficulty] = useState<Card['difficulty']>(card.difficulty);
  const [dueDate, setDueDate] = useState(card.dueDate || '');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(card.tags);
  const [phaseId, setPhaseId] = useState<string | null>(card.phaseId || null);
  const [stream, setStream] = useState<string | null>(card.stream || null);

  // Enterprise PM Attributes
  const [taskId, setTaskId] = useState<string>(card.taskId || '');
  const [epic, setEpic] = useState<string>(card.epic || '');
  const [sprint, setSprint] = useState<string>(card.sprint || '');
  const [priority, setPriority] = useState<string>(card.priority || '');
  const [initiative, setInitiative] = useState<string>(card.initiative || '');
  const [dod, setDod] = useState<string>(card.dod || '');
  const [dependencyNote, setDependencyNote] = useState<string>(card.dependencyNote || '');

  // Transfer card to another board states
  const otherBoards = (projectBoards || []).filter(b => b.id !== currentBoardId);
  const [targetBoardId, setTargetBoardId] = useState<string>(otherBoards[0]?.id || '');
  const [targetColumnId, setTargetColumnId] = useState<string>('');
  const [targetColumns, setTargetColumns] = useState<{ id: string; name: string }[]>([]);
  const [isFetchingTargetCols, setIsFetchingTargetCols] = useState<boolean>(false);

  useEffect(() => {
    if (!targetBoardId) return;
    const fetchTargetCols = async () => {
      setIsFetchingTargetCols(true);
      try {
        const res = await fetch(`/api/boards/${targetBoardId}/columns`);
        if (res.ok) {
          const cols = await res.json();
          setTargetColumns(cols);
          if (cols.length > 0) {
            setTargetColumnId(cols[0].id);
          } else {
            setTargetColumnId('');
          }
        }
      } catch (err) {
        console.error('Error fetching target board columns:', err);
      } finally {
        setIsFetchingTargetCols(false);
      }
    };
    fetchTargetCols();
  }, [targetBoardId]);

  const handleExecuteTransfer = () => {
    if (!targetBoardId || !targetColumnId) return;
    const targetBoard = (projectBoards || []).find(b => b.id === targetBoardId);
    const targetCol = targetColumns.find(c => c.id === targetColumnId);

    triggerConfirm({
      title: 'Transfer Card to Another Board',
      message: `Do you want to transfer card "${title}" to board "${targetBoard?.name || ''}" in column "${targetCol?.name || ''}"?`,
      confirmText: 'Transfer Card',
      onConfirm: async () => {
        if (onMoveCardToBoard) {
          await onMoveCardToBoard(card.id, targetBoardId, targetColumnId);
        }
      }
    });
  };

  // RACI States
  const [responsibleId, setResponsibleId] = useState<string | null>(card.responsibleId || null);
  const [accountableId, setAccountableId] = useState<string | null>(card.accountableId || null);
  const [consultedIds, setConsultedIds] = useState<string[]>(card.consultedIds || []);
  const [informedIds, setInformedIds] = useState<string[]>(card.informedIds || []);

  // Team Members State with Fallback & ID Deduplication
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(() => {
    const list = members && members.length > 0 ? members : DEFAULT_MEMBERS_FALLBACK;
    const map = new Map<string, TeamMember>();
    list.forEach((m, idx) => {
      if (m) {
        const id = m.id || `m_${idx}`;
        if (!map.has(id)) map.set(id, { ...m, id });
      }
    });
    return Array.from(map.values());
  });

  useEffect(() => {
    if (members && members.length > 0) {
      const map = new Map<string, TeamMember>();
      members.forEach((m, idx) => {
        if (m) {
          const id = m.id || `m_${idx}`;
          if (!map.has(id)) map.set(id, { ...m, id });
        }
      });
      setTeamMembers(Array.from(map.values()));
    }
  }, [members]);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('');
  const [showAddMemberForm, setShowAddMemberForm] = useState(false);

  useEffect(() => {
    if (members && members.length > 0) {
      setTeamMembers(members);
    }
  }, [members]);

  const handleAddNewMember = () => {
    if (!newMemberName.trim()) return;
    const colors = ['bg-indigo-600', 'bg-emerald-500', 'bg-amber-500', 'bg-blue-600', 'bg-rose-500', 'bg-purple-600'];
    const newM: TeamMember = {
      id: `m_${Date.now()}`,
      name: newMemberName.trim(),
      role: newMemberRole.trim() || 'Team Member',
      initials: newMemberName.trim().split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase(),
      color: colors[teamMembers.length % colors.length]
    };
    setTeamMembers(prev => [...prev, newM]);
    setNewMemberName('');
    setNewMemberRole('');
    setShowAddMemberForm(false);
  };

  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  // Comments & Progress States
  const [comments, setComments] = useState<Comment[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [commentAuthor, setCommentAuthor] = useState('Slaviša');
  const [manualProgress, setManualProgress] = useState<number>(card.progress || 0);

  const [isAILoading, setIsAILoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const [validationResult, setValidationResult] = useState<AIEvaluation | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  // Fetch subtasks and comments on mount
  useEffect(() => {
    fetchSubtasks();
    fetchComments();
  }, [card.id]);

  const fetchSubtasks = async () => {
    try {
      const res = await fetch(`/api/cards/${card.id}/subtasks`);
      if (res.ok) {
        const data = await res.json();
        setSubtasks(data);
        if (Array.isArray(data)) {
          data.forEach((s: Subtask) => updateLocalSubtaskBackup(s, 'add'));
        }
      }
    } catch (err) {
      console.error('Error fetching subtasks:', err);
    }
  };

  const fetchComments = async () => {
    try {
      const res = await fetch(`/api/cards/${card.id}/comments`);
      if (res.ok) {
        const data = await res.json();
        setComments(data);
      }
    } catch (err) {
      console.error('Error fetching comments:', err);
    }
  };

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardId: card.id,
          author: commentAuthor,
          text: newCommentText.trim()
        })
      });
      if (res.ok) {
        const newComm = await res.json();
        setComments([...comments, newComm]);
        setNewCommentText('');
      }
    } catch (err) {
      console.error('Error adding comment:', err);
    }
  };

  const handleDeleteComment = async (id: string) => {
    try {
      const res = await fetch(`/api/comments/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setComments(comments.filter(c => c.id !== id));
      }
    } catch (err) {
      console.error('Error deleting comment:', err);
    }
  };

  const handleSaveBasic = async () => {
    await onUpdateCard(card.id, {
      title,
      description,
      storyPoints: storyPoints === '' ? null : Number(storyPoints),
      difficulty,
      dueDate: dueDate || null,
      tags,
      progress: manualProgress,
      responsibleId,
      accountableId,
      consultedIds,
      informedIds,
      phaseId,
      stream
    });
  };

  const handleAddSubtask = async (e: FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim()) return;
    try {
      const res = await fetch('/api/subtasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardId: card.id, title: newSubtaskTitle.trim() })
      });
      if (res.ok) {
        const newSub = await res.json();
        setSubtasks([...subtasks, newSub]);
        updateLocalSubtaskBackup(newSub, 'add');
        setNewSubtaskTitle('');
      }
    } catch (err) {
      console.error('Error creating subtask:', err);
    }
  };

  const handleToggleSubtask = async (subtask: Subtask) => {
    try {
      const updatedStatus = !subtask.isCompleted;
      const res = await fetch(`/api/subtasks/${subtask.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isCompleted: updatedStatus })
      });
      if (res.ok) {
        const updatedObj = { ...subtask, isCompleted: updatedStatus };
        setSubtasks(
          subtasks.map(s => (s.id === subtask.id ? updatedObj : s))
        );
        updateLocalSubtaskBackup(updatedObj, 'update');
      }
    } catch (err) {
      console.error('Error toggling subtask:', err);
    }
  };

  const handleDeleteSubtask = async (id: string) => {
    const sub = subtasks.find(s => s.id === id);
    triggerConfirm({
      title: 'Delete Subtask',
      message: `Are you sure you want to permanently delete subtask "${sub?.title || ''}"?`,
      confirmText: 'Delete',
      isDestructive: true,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/subtasks/${id}`, { method: 'DELETE' });
          if (res.ok) {
            setSubtasks(subtasks.filter(s => s.id !== id));
            updateLocalSubtaskBackup({ id }, 'delete');
          }
        } catch (err) {
          console.error('Error deleting subtask:', err);
        }
      }
    });
  };

  const handleAddTag = (e: FormEvent) => {
    e.preventDefault();
    if (!tagInput.trim()) return;
    if (!tags.includes(tagInput.trim())) {
      const newTags = [...tags, tagInput.trim()];
      setTags(newTags);
      onUpdateCard(card.id, { tags: newTags });
    }
    setTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const newTags = tags.filter(t => t !== tagToRemove);
    setTags(newTags);
    onUpdateCard(card.id, { tags: newTags });
  };

  // AI PM Breakdown Action
  const handleAIBreakdown = async () => {
    setIsAILoading(true);
    setAiError(null);
    setAiNotice(null);
    try {
      // First save what's currently written
      await handleSaveBasic();

      const res = await fetch('/api/ai/breakdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'AI request failed.');
      }

      const data: AIExplanation = await res.json();

      if (data.isFallback || data.notice) {
        setAiNotice(data.notice || '⚠️ Response provided without AI service (Gemini AI unavailable). Subtasks generated via local rule engine.');
      }

      // Update basic fields
      setStoryPoints(data.story_points);
      setDifficulty(data.difficulty);
      
      const combinedTags = Array.from(new Set([...tags, ...(data.tags || [])]));
      setTags(combinedTags);

      await onUpdateCard(card.id, {
        storyPoints: data.story_points,
        difficulty: data.difficulty,
        tags: combinedTags
      });

      // Clear old subtasks and insert new ones
      for (const sub of subtasks) {
        await fetch(`/api/subtasks/${sub.id}`, { method: 'DELETE' });
      }

      const insertedSubtasks: Subtask[] = [];
      for (const sub of data.subtasks) {
        const sRes = await fetch('/api/subtasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cardId: card.id, title: sub.title })
        });
        if (sRes.ok) {
          const newS = await sRes.json();
          insertedSubtasks.push(newS);
        }
      }
      setSubtasks(insertedSubtasks);
    } catch (err: any) {
      console.error('AI Breakdown Error:', err);
      setAiError(err.message || 'An error occurred during task analysis.');
    } finally {
      setIsAILoading(false);
    }
  };

  // AI PM Validation Action
  const handleAIValidate = async () => {
    setIsValidating(true);
    setValidationResult(null);
    try {
      const res = await fetch('/api/ai/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description })
      });
      if (res.ok) {
        const data = await res.json();
        setValidationResult(data);
      } else {
        throw new Error('Validation failed.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsValidating(false);
    }
  };

  const handleApplySuggestedTags = async () => {
    if (!validationResult) return;
    const combinedTags = Array.from(new Set([...tags, ...validationResult.suggestedTags]));
    setTags(combinedTags);
    await onUpdateCard(card.id, { tags: combinedTags });
    setValidationResult(null);
  };

  const getDifficultyBadgeColor = (diff: Card['difficulty']) => {
    switch (diff) {
      case 'Easy': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Medium': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Hard': return 'bg-rose-50 text-rose-700 border-rose-200';
      default: return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  return (
    <div id={`modal-${card.id}`} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.15 }}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-start bg-slate-50 dark:bg-slate-900/90">
          <div className="flex-1 min-w-0 mr-4">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono px-2 py-0.5 bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-md">
                Column: {columnName}
              </span>
              {difficulty && (
                <span className={`text-xs font-medium border px-2 py-0.5 rounded-md ${getDifficultyBadgeColor(difficulty)}`}>
                  {difficulty === 'Easy' ? 'Easy' : difficulty === 'Medium' ? 'Medium' : 'Hard'}
                </span>
              )}
              {storyPoints && (
                <span className="text-xs font-mono font-medium px-2 py-0.5 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60 rounded-md">
                  {storyPoints} SP
                </span>
              )}
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleSaveBasic}
              className="text-xl font-display font-bold text-slate-800 dark:text-slate-100 mt-2 bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-blue-500 focus:outline-none w-full py-1"
              placeholder="Card Title"
            />
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {aiNotice && (
            <div className="md:col-span-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs flex items-center justify-between gap-2 shadow-2xs">
              <div className="flex items-center gap-2">
                <AlertCircle size={15} className="text-amber-600 shrink-0" />
                <span className="font-medium">{aiNotice}</span>
              </div>
              <button
                onClick={() => setAiNotice(null)}
                className="text-amber-700 hover:text-amber-900 text-xs font-bold px-2 py-0.5 hover:bg-amber-100 rounded-lg transition-colors cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Left Column: Details & Checklist */}
          <div className="md:col-span-2 space-y-6">
            {/* Description */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-200 font-display">Task Description</label>
                <button
                  onClick={handleAIValidate}
                  disabled={isValidating}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 flex items-center gap-1 font-medium transition-colors cursor-pointer"
                >
                  <Sparkles size={13} className={isValidating ? "animate-spin" : ""} />
                  {isValidating ? 'Validating...' : 'AI Validate Description'}
                </button>
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={handleSaveBasic}
                rows={4}
                className="w-full text-sm text-slate-600 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl p-3 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 focus:outline-none resize-none bg-slate-50/50 dark:bg-slate-800/70 hover:bg-white dark:hover:bg-slate-800 transition-colors"
                placeholder="Enter a detailed task description for developers to rely on..."
              />

              {/* AI Validation Result Box */}
              <AnimatePresence>
                {validationResult && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className={`p-4 rounded-xl border text-sm space-y-2 ${
                      validationResult.isValid
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                        : 'bg-amber-50/70 border-amber-200 text-amber-800'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {validationResult.isValid ? (
                        <CheckCircle size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className="font-semibold block font-display">
                          {validationResult.isValid ? 'Description is clear' : 'Suggestions for description improvement'}
                        </span>
                        <p className="text-slate-600 text-xs mt-1 leading-relaxed">{validationResult.feedback}</p>
                      </div>
                    </div>
                    {validationResult.suggestedTags.length > 0 && (
                      <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-slate-500 mr-1">AI suggested tags:</span>
                        {validationResult.suggestedTags.map(tag => (
                          <span key={tag} className="text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-mono">
                            {tag}
                          </span>
                        ))}
                        <button
                          onClick={handleApplySuggestedTags}
                          className="ml-auto text-xs bg-blue-600 hover:bg-blue-700 text-white font-medium px-2 py-1 rounded-md transition-all shrink-0 cursor-pointer"
                        >
                          Apply all
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Checklist / Subtasks */}
            <div className="space-y-3">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <CheckSquare size={16} className="text-slate-500" />
                  <span className="text-sm font-semibold text-slate-700 font-display">Subtasks / Checklist</span>
                </div>
                {subtasks.length > 0 && (
                  <span className="text-xs font-mono font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                    {subtasks.filter(s => s.isCompleted).length}/{subtasks.length}
                  </span>
                )}
              </div>

              {/* Checklist progress bar */}
              {subtasks.length > 0 && (
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300"
                    style={{
                      width: `${(subtasks.filter(s => s.isCompleted).length / subtasks.length) * 100}%`
                    }}
                  />
                </div>
              )}

              {/* Subtasks list */}
              <div className="space-y-2">
                {subtasks.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors border border-slate-100/50 dark:border-slate-800 group"
                  >
                    <label className="flex items-center gap-2.5 cursor-pointer flex-1 select-none">
                      <input
                        type="checkbox"
                        checked={sub.isCompleted}
                        onChange={() => handleToggleSubtask(sub)}
                        className="w-4 h-4 text-blue-600 border-slate-300 dark:border-slate-600 rounded-sm focus:ring-blue-500 focus:outline-none"
                      />
                      <span className={`text-sm text-slate-600 dark:text-slate-300 ${sub.isCompleted ? 'line-through text-slate-400 dark:text-slate-500' : ''}`}>
                        {sub.title}
                      </span>
                    </label>
                    <button
                      onClick={() => handleDeleteSubtask(sub.id)}
                      className="p-1 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 hover:opacity-100 transition-all cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}

                {subtasks.length === 0 && (
                  <p className="text-xs text-slate-400 italic text-center py-4">
                    No subtasks created yet. Use "AI Assist" to decompose work automatically.
                  </p>
                )}
              </div>

              {/* Add Subtask Form */}
              <form onSubmit={handleAddSubtask} className="flex gap-2">
                <input
                  type="text"
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  placeholder="Add new item..."
                  className="flex-1 text-xs text-slate-600 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-800 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-colors"
                />
                <button
                  type="submit"
                  className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-lg p-2 transition-all flex items-center justify-center cursor-pointer"
                >
                  <Plus size={14} />
                </button>
              </form>
            </div>

            {/* Comments Section */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <MessageSquare size={16} className="text-slate-500 dark:text-slate-400" />
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 font-display">
                  Comments & Discussion ({comments.length})
                </span>
              </div>

              {/* Add Comment Form */}
              <form onSubmit={handleAddComment} className="space-y-2.5 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 p-3.5 rounded-xl">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                      Author:
                    </span>
                    <select
                      value={commentAuthor}
                      onChange={(e) => setCommentAuthor(e.target.value)}
                      className="text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="Slaviša">Slaviša (JD)</option>
                      <option value="Marko">Marko (MK)</option>
                      <option value="Ana">Ana (AS)</option>
                    </select>
                  </div>
                  <span className="text-[9px] text-slate-400 font-mono uppercase tracking-widest font-bold">
                    New comment
                  </span>
                </div>

                <div className="relative">
                  <textarea
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    placeholder="Enter comment or note..."
                    rows={2}
                    className="w-full text-xs text-slate-600 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 pr-10 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none resize-none bg-white dark:bg-slate-900 transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={!newCommentText.trim()}
                    className="absolute right-2 bottom-3 p-1.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 hover:text-indigo-700 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <Send size={13} />
                  </button>
                </div>
              </form>

              {/* Comments List */}
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {comments.map((comm) => (
                  <div key={comm.id} className="group flex gap-3 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border border-transparent hover:border-slate-100 dark:hover:border-slate-800">
                    <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-[10px] text-white font-bold shadow-xs bg-indigo-500">
                      {comm.author.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{comm.author}</span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(comm.createdAt).toLocaleDateString('en-US', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(comm.id)}
                          className="p-1 rounded text-slate-300 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                          title="Delete comment"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed">
                        {comm.text}
                      </p>
                    </div>
                  </div>
                ))}

                {comments.length === 0 && (
                  <div className="text-center py-6 text-slate-400 italic text-xs">
                    No comments on this task. Start a discussion with the team above!
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Settings & AI Actions */}
          <div className="space-y-6 border-t md:border-t-0 md:border-l border-slate-100 pt-6 md:pt-0 md:pl-6">
            {/* AI Action Panel */}
            <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 space-y-3 shadow-xs">
              <div className="flex items-center gap-1.5 text-blue-800">
                <Sparkles size={16} className="text-blue-600" />
                <span className="text-xs font-bold uppercase tracking-wider font-display">SmartPM Assistant</span>
              </div>
              <p className="text-slate-600 text-xs leading-relaxed">
                Let AI automatically decompose this task into technical subtasks, estimate Story Points, evaluate difficulty, and add tags.
              </p>
              
              <button
                type="button"
                onClick={handleAIBreakdown}
                disabled={isAILoading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-xs font-medium py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5 shadow-sm transition-all animate-glow disabled:cursor-not-allowed cursor-pointer"
              >
                <Sparkles size={14} className={isAILoading ? "animate-spin" : ""} />
                {isAILoading ? 'Analyzing & decomposing...' : 'AI Assist'}
              </button>

              {aiError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-start gap-1.5">
                  <ShieldAlert size={14} className="shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}
            </div>

            {/* Properties Form */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider font-display">Card Properties</h4>

              {/* Story Points */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Story Points (1, 2, 3, 5, 8)</label>
                <select
                  value={storyPoints}
                  onChange={(e) => {
                    const val = e.target.value === '' ? '' : Number(e.target.value);
                    setStoryPoints(val);
                    onUpdateCard(card.id, { storyPoints: val === '' ? null : val });
                  }}
                  className="w-full text-xs text-slate-600 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">Undefined</option>
                  <option value="1">1 SP (Very Easy)</option>
                  <option value="2">2 SP (Easy)</option>
                  <option value="3">3 SP (Medium)</option>
                  <option value="5">5 SP (Complex)</option>
                  <option value="8">8 SP (Very Complex)</option>
                </select>
              </div>

              {/* Difficulty */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Difficulty</label>
                <div className="flex gap-1">
                  {(['Easy', 'Medium', 'Hard'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => {
                        const newDiff = difficulty === diff ? null : diff;
                        setDifficulty(newDiff);
                        onUpdateCard(card.id, { difficulty: newDiff });
                      }}
                      className={`flex-1 text-[10px] font-semibold py-1.5 px-2 rounded-md border text-center transition-all cursor-pointer ${
                        difficulty === diff
                          ? diff === 'Easy'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : diff === 'Medium'
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-rose-600 text-white border-rose-600'
                          : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {diff === 'Easy' ? 'Easy' : diff === 'Medium' ? 'Medium' : 'Hard'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Due Date */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                  <Calendar size={13} /> Due Date
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => {
                    setDueDate(e.target.value);
                    onUpdateCard(card.id, { dueDate: e.target.value || null });
                  }}
                  className="w-full text-xs text-slate-600 border border-slate-200 rounded-lg p-2 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Sprint & Epic / PM Attributes (First-class Attributes) */}
              <div className="space-y-3 bg-amber-50/50 border border-amber-200/70 rounded-xl p-3.5 dark:bg-amber-950/20 dark:border-amber-900/40">
                <div className="flex items-center justify-between border-b border-amber-200/60 pb-1.5 dark:border-amber-800/50">
                  <div className="flex items-center gap-1.5">
                    <Layers size={13} className="text-amber-700 dark:text-amber-400" />
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-200 font-display">Sprint & Epic Attributes</span>
                  </div>
                  {epic && (
                    <span className="text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded">
                      {epic}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {/* Task ID / Code */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Task ID</label>
                    <input
                      type="text"
                      placeholder="e.g. GOV-001"
                      value={taskId}
                      onChange={(e) => setTaskId(e.target.value)}
                      onBlur={() => onUpdateCard(card.id, { taskId: taskId.trim() || null })}
                      className="w-full text-xs font-mono text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  {/* Priority */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Priority</label>
                    <select
                      value={priority}
                      onChange={(e) => {
                        const val = e.target.value || null;
                        setPriority(e.target.value);
                        onUpdateCard(card.id, { priority: val });
                      }}
                      className="w-full text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    >
                      <option value="">None</option>
                      <option value="P0" className="text-rose-600 font-bold">🔴 P0 - Critical / Blocker</option>
                      <option value="P1" className="text-amber-600 font-bold">🟡 P1 - High</option>
                      <option value="P2" className="text-blue-600 font-bold">🔵 P2 - Medium</option>
                      <option value="P3" className="text-slate-500">⚪ P3 - Low</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {/* Sprint */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Sprint</label>
                    <input
                      type="text"
                      placeholder="e.g. W00, W01..."
                      value={sprint}
                      onChange={(e) => setSprint(e.target.value)}
                      onBlur={() => onUpdateCard(card.id, { sprint: sprint.trim() || null })}
                      className="w-full text-xs font-mono text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  {/* Epic */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Epic</label>
                    <input
                      type="text"
                      placeholder="e.g. GOV, PROD, BUS..."
                      value={epic}
                      onChange={(e) => setEpic(e.target.value)}
                      onBlur={() => onUpdateCard(card.id, { epic: epic.trim() || null })}
                      className="w-full text-xs font-mono font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>

                {/* Initiative */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Initiative / Domain</label>
                  <input
                    type="text"
                    placeholder="e.g. Founder/IP/legal, Product scope..."
                    value={initiative}
                    onChange={(e) => setInitiative(e.target.value)}
                    onBlur={() => onUpdateCard(card.id, { initiative: initiative.trim() || null })}
                    className="w-full text-xs text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                {/* Definition of Done (DoD) */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Definition of Done (DoD)</label>
                  <input
                    type="text"
                    placeholder="e.g. Legal/IP review, Scope freeze..."
                    value={dod}
                    onChange={(e) => setDod(e.target.value)}
                    onBlur={() => onUpdateCard(card.id, { dod: dod.trim() || null })}
                    className="w-full text-xs text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                {/* Dependency / Note */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Dependency / Note</label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Pre bilo kakvog osnivanja/investicije..."
                    value={dependencyNote}
                    onChange={(e) => setDependencyNote(e.target.value)}
                    onBlur={() => onUpdateCard(card.id, { dependencyNote: dependencyNote.trim() || null })}
                    className="w-full text-xs text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500 resize-none"
                  />
                </div>
              </div>

              {/* Strategic Link (P2) */}
              <div className="space-y-3 bg-indigo-50/50 border border-indigo-100 rounded-xl p-3.5 dark:bg-indigo-950/20 dark:border-indigo-900/40">
                <div className="flex items-center gap-1.5 border-b border-indigo-200/50 pb-1.5 dark:border-indigo-800/50">
                  <Sparkles size={13} className="text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200 font-display">Strategic Link (P2)</span>
                </div>

                {/* Project Phase Link */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Project Phase</label>
                  <select
                    value={phaseId || ''}
                    onChange={(e) => {
                      const val = e.target.value || null;
                      setPhaseId(val);
                      onUpdateCard(card.id, { phaseId: val });
                    }}
                    className="w-full text-xs text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">No Phase (Unlinked)</option>
                    <option value="p1">Faza 1: Istraživanje i Arhitektura (Discovery)</option>
                    <option value="p2">Faza 2: Razvoj MVP Modula (Development)</option>
                    <option value="p3">Faza 3: Integracija i Automatizacija (Integrations)</option>
                    <option value="p4">Faza 4: QA, Testing i Launch (Deployment)</option>
                  </select>
                </div>

                {/* Workstream Link */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Workstream</label>
                  <select
                    value={stream || ''}
                    onChange={(e) => {
                      const val = e.target.value || null;
                      setStream(val);
                      onUpdateCard(card.id, { stream: val });
                    }}
                    className="w-full text-xs text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">No Workstream</option>
                    <option value="Design">🎨 Design & UX</option>
                    <option value="Backend">⚙️ Backend & DB</option>
                    <option value="Frontend">💻 Frontend Dev</option>
                    <option value="DevOps">🚀 DevOps & Cloud</option>
                  </select>
                </div>
              </div>

              {/* RACI Roles Section */}
              <div className="space-y-3 bg-slate-50 border border-slate-100 rounded-xl p-3.5 dark:bg-slate-800/50 dark:border-slate-700/50">
                <div className="flex items-center justify-between border-b border-slate-200/60 pb-1.5 dark:border-slate-700/60">
                  <div className="flex items-center gap-1.5">
                    <User size={13} className="text-slate-500" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200 font-display">RACI Matrix</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddMemberForm(!showAddMemberForm)}
                    className="text-[10px] font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 flex items-center gap-1 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded transition-all cursor-pointer"
                  >
                    <UserPlus size={11} />
                    {showAddMemberForm ? 'Close' : '+ Add Member'}
                  </button>
                </div>

                {/* Form for adding a new team member */}
                {showAddMemberForm && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="p-2.5 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-900 rounded-lg space-y-2 text-xs"
                  >
                    <span className="font-bold text-slate-700 dark:text-slate-300 text-[11px] block">New Team Member</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="text"
                        placeholder="Full Name..."
                        value={newMemberName}
                        onChange={(e) => setNewMemberName(e.target.value)}
                        className="p-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      <input
                        type="text"
                        placeholder="Role (e.g. QA)..."
                        value={newMemberRole}
                        onChange={(e) => setNewMemberRole(e.target.value)}
                        className="p-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddNewMember}
                      disabled={!newMemberName.trim()}
                      className="w-full py-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-[11px] rounded transition-colors cursor-pointer"
                    >
                      Save Member
                    </button>
                  </motion.div>
                )}

                {/* Responsible (R) */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">R - Responsible</span>
                    <span className="text-[9px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-400 px-1 rounded font-mono font-bold">Executes</span>
                  </div>
                  <select
                    value={responsibleId || ''}
                    onChange={(e) => {
                      const val = e.target.value || null;
                      setResponsibleId(val);
                      onUpdateCard(card.id, { responsibleId: val });
                    }}
                    className="w-full text-xs text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">None (Unassigned)</option>
                    {teamMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Accountable (A) */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">A - Accountable</span>
                    <span className="text-[9px] bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-400 px-1 rounded font-mono font-bold">Approves</span>
                  </div>
                  <select
                    value={accountableId || ''}
                    onChange={(e) => {
                      const val = e.target.value || null;
                      setAccountableId(val);
                      onUpdateCard(card.id, { accountableId: val });
                    }}
                    className="w-full text-xs text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg p-2 bg-white dark:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">None (Unassigned)</option>
                    {teamMembers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Consulted (C) */}
                <RaciMultiSelectDropdown
                  label="C - Consulted"
                  badgeLabel="Advises"
                  badgeColor="bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-400"
                  selectedIds={consultedIds}
                  onChange={(newVal) => {
                    setConsultedIds(newVal);
                    onUpdateCard(card.id, { consultedIds: newVal });
                  }}
                  members={teamMembers}
                  placeholder="Select consulted members..."
                />

                {/* Informed (I) */}
                <RaciMultiSelectDropdown
                  label="I - Informed"
                  badgeLabel="Informed"
                  badgeColor="bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-400"
                  selectedIds={informedIds}
                  onChange={(newVal) => {
                    setInformedIds(newVal);
                    onUpdateCard(card.id, { informedIds: newVal });
                  }}
                  members={teamMembers}
                  placeholder="Select members to inform..."
                />
              </div>

              {/* Completion Percentage */}
              <div className="space-y-1.5 p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/60 rounded-xl">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 font-display">Completion Percentage</label>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                    {subtasks.length > 0 
                      ? `${Math.round((subtasks.filter(s => s.isCompleted).length / subtasks.length) * 100)}%`
                      : `${manualProgress}%`
                    }
                  </span>
                </div>
                
                {subtasks.length > 0 ? (
                  <div>
                    <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-indigo-600 transition-all duration-300"
                        style={{ width: `${(subtasks.filter(s => s.isCompleted).length / subtasks.length) * 100}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-slate-400 font-medium mt-1 block leading-tight">
                      * Calculated automatically based on completed subtasks.
                    </span>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={manualProgress}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setManualProgress(val);
                        onUpdateCard(card.id, { progress: val });
                      }}
                      className="w-full accent-indigo-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-[9px] text-slate-400 font-medium">
                      <span>0%</span>
                      <span>50%</span>
                      <span>100%</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Tags Section */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Tags</label>
                
                {/* Current tags */}
                <div className="flex flex-wrap gap-1">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] font-mono font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded flex items-center gap-1 group transition-colors cursor-pointer"
                      onClick={() => handleRemoveTag(tag)}
                    >
                      {tag}
                      <X size={8} className="text-slate-400 group-hover:text-slate-600 shrink-0" />
                    </span>
                  ))}
                  {tags.length === 0 && <span className="text-[10px] text-slate-400 italic">No tags</span>}
                </div>

                {/* Add Tag */}
                <form onSubmit={handleAddTag} className="flex gap-1">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    placeholder="New tag..."
                    className="flex-1 text-xs text-slate-600 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-lg px-2.5 text-xs font-medium cursor-pointer"
                  >
                    Add
                  </button>
                </form>
              </div>

              {/* Transfer Card to Another Board */}
              <div className="space-y-3.5 bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-950 text-white border border-indigo-800/80 rounded-xl p-4 mt-4 shadow-lg relative overflow-hidden">
                <div className="flex items-center justify-between border-b border-indigo-800/60 pb-2.5">
                  <div className="flex items-center gap-2 text-white font-bold text-xs sm:text-sm font-display tracking-tight">
                    <div className="w-6 h-6 rounded-md bg-indigo-600/90 flex items-center justify-center text-white shrink-0 shadow-xs">
                      <ArrowRightLeft size={13} />
                    </div>
                    <span>Transfer to Another Board</span>
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-200 bg-indigo-900/90 px-2 py-0.5 rounded border border-indigo-700/60">
                    Project
                  </span>
                </div>

                <p className="text-xs text-indigo-100/90 leading-relaxed font-normal">
                  Transfer this card to another board within the project (e.g., from <strong className="text-white">Backlog</strong> to <strong className="text-white">Main Sprint Board</strong>).
                </p>

                {otherBoards.length === 0 ? (
                  <div className="p-3 bg-indigo-900/40 border border-indigo-800/60 rounded-lg text-xs text-indigo-200 italic leading-relaxed">
                    Currently you have only 1 board in this project. Create an additional board (e.g. "Backlog & Ideas") in the top project menu to transfer tasks.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Select Target Board */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider block">Destination Board</label>
                      <select
                        value={targetBoardId}
                        onChange={(e) => setTargetBoardId(e.target.value)}
                        className="w-full text-xs font-semibold text-slate-100 bg-slate-900 border border-indigo-700/70 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-400 focus:outline-none cursor-pointer shadow-xs"
                      >
                        {otherBoards.map((b) => (
                          <option key={b.id} value={b.id} className="bg-slate-900 text-white">
                            📋 {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Select Target Column */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider block">Destination Column</label>
                      {isFetchingTargetCols ? (
                        <div className="text-xs text-indigo-300 py-2 font-mono flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-indigo-400 animate-ping"></span>
                          Loading columns...
                        </div>
                      ) : targetColumns.length === 0 ? (
                        <div className="text-xs text-rose-300 py-1.5 font-medium">Selected board has no columns.</div>
                      ) : (
                        <select
                          value={targetColumnId}
                          onChange={(e) => setTargetColumnId(e.target.value)}
                          className="w-full text-xs font-semibold text-slate-100 bg-slate-900 border border-indigo-700/70 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-400 focus:outline-none cursor-pointer shadow-xs"
                        >
                          {targetColumns.map((col) => (
                            <option key={col.id} value={col.id} className="bg-slate-900 text-white">
                              📌 {col.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {/* Action Button */}
                    <button
                      type="button"
                      onClick={handleExecuteTransfer}
                      disabled={!targetBoardId || !targetColumnId || isFetchingTargetCols}
                      className="w-full mt-2 bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowRightLeft size={14} className="shrink-0" />
                      <span>Transfer card to selected board</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Actions Footer */}
            <div className="pt-6 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  triggerConfirm({
                    title: 'Delete Card',
                    message: `Are you sure you want to permanently delete card "${card.title}"? This action cannot be undone.`,
                    confirmText: 'Delete Card',
                    isDestructive: true,
                    onConfirm: () => {
                      onDeleteCard(card.id);
                    }
                  });
                }}
                className="w-full py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-medium rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Trash2 size={14} />
                Delete Card
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
