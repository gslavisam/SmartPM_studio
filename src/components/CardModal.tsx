import { useState, useEffect } from 'react';
import { FormEvent } from 'react';
import { Card, Subtask, AIExplanation, AIEvaluation, Comment, TeamMember } from '../types.js';
import { X, CheckSquare, Plus, Trash2, Sparkles, AlertCircle, CheckCircle, Calendar, ShieldAlert, MessageSquare, Send, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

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
}

export default function CardModal({
  card,
  columnName,
  onClose,
  onUpdateCard,
  onDeleteCard,
  triggerConfirm,
  members = []
}: CardModalProps) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [storyPoints, setStoryPoints] = useState<number | ''>(card.storyPoints || '');
  const [difficulty, setDifficulty] = useState<Card['difficulty']>(card.difficulty);
  const [dueDate, setDueDate] = useState(card.dueDate || '');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(card.tags);

  // RACI States
  const [responsibleId, setResponsibleId] = useState<string | null>(card.responsibleId || null);
  const [accountableId, setAccountableId] = useState<string | null>(card.accountableId || null);
  const [consultedIds, setConsultedIds] = useState<string[]>(card.consultedIds || []);
  const [informedIds, setInformedIds] = useState<string[]>(card.informedIds || []);

  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  // Comments & Progress States
  const [comments, setComments] = useState<Comment[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [commentAuthor, setCommentAuthor] = useState('Slaviša');
  const [manualProgress, setManualProgress] = useState<number>(card.progress || 0);

  const [isAILoading, setIsAILoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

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
      informedIds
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
        setSubtasks(
          subtasks.map(s => (s.id === subtask.id ? { ...s, isCompleted: updatedStatus } : s))
        );
      }
    } catch (err) {
      console.error('Error toggling subtask:', err);
    }
  };

  const handleDeleteSubtask = async (id: string) => {
    const sub = subtasks.find(s => s.id === id);
    triggerConfirm({
      title: 'Obriši podzadatak',
      message: `Da li ste sigurni da želite da trajno obrišete podzadatak "${sub?.title || ''}"?`,
      confirmText: 'Obriši',
      isDestructive: true,
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/subtasks/${id}`, { method: 'DELETE' });
          if (res.ok) {
            setSubtasks(subtasks.filter(s => s.id !== id));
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
        throw new Error(errorData.error || 'Neuspešan AI zahtev.');
      }

      const data: AIExplanation = await res.json();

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
      setAiError(err.message || 'Došlo je do greške prilikom analize zadatka.');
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
        throw new Error('Validacija nije uspela.');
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
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-start bg-slate-50">
          <div className="flex-1 min-w-0 mr-4">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono px-2 py-0.5 bg-slate-200/80 text-slate-700 rounded-md">
                Kolona: {columnName}
              </span>
              {difficulty && (
                <span className={`text-xs font-medium border px-2 py-0.5 rounded-md ${getDifficultyBadgeColor(difficulty)}`}>
                  {difficulty === 'Easy' ? 'Jednostavno' : difficulty === 'Medium' ? 'Srednje' : 'Kompleksno'}
                </span>
              )}
              {storyPoints && (
                <span className="text-xs font-mono font-medium px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-md">
                  {storyPoints} SP
                </span>
              )}
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={handleSaveBasic}
              className="text-xl font-display font-bold text-slate-800 mt-2 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-500 focus:outline-none w-full py-1"
              placeholder="Naslov kartice"
            />
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left Column: Details & Checklist */}
          <div className="md:col-span-2 space-y-6">
            {/* Opis */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-sm font-semibold text-slate-700 font-display">Opis Zadatka</label>
                <button
                  onClick={handleAIValidate}
                  disabled={isValidating}
                  className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium transition-colors"
                >
                  <Sparkles size={13} className={isValidating ? "animate-spin" : ""} />
                  {isValidating ? 'Validacija...' : 'AI Validacija Opisa'}
                </button>
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={handleSaveBasic}
                rows={4}
                className="w-full text-sm text-slate-600 border border-slate-200 rounded-xl p-3 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 focus:outline-none resize-none bg-slate-50/50 hover:bg-white transition-colors"
                placeholder="Unesite detaljan opis zadatka na koji programer može da se osloni..."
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
                          {validationResult.isValid ? 'Opis je dovoljno jasan' : 'Predlog za poboljšanje opisa'}
                        </span>
                        <p className="text-slate-600 text-xs mt-1 leading-relaxed">{validationResult.feedback}</p>
                      </div>
                    </div>
                    {validationResult.suggestedTags.length > 0 && (
                      <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-slate-500 mr-1">AI predlaže tagove:</span>
                        {validationResult.suggestedTags.map(tag => (
                          <span key={tag} className="text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-mono">
                            {tag}
                          </span>
                        ))}
                        <button
                          onClick={handleApplySuggestedTags}
                          className="ml-auto text-xs bg-blue-600 hover:bg-blue-700 text-white font-medium px-2 py-1 rounded-md transition-all shrink-0"
                        >
                          Primeni sve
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
                  <span className="text-sm font-semibold text-slate-700 font-display">Podzadaci / Checklist</span>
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
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 transition-colors border border-slate-100/50"
                  >
                    <label className="flex items-center gap-2.5 cursor-pointer flex-1 select-none">
                      <input
                        type="checkbox"
                        checked={sub.isCompleted}
                        onChange={() => handleToggleSubtask(sub)}
                        className="w-4 h-4 text-blue-600 border-slate-300 rounded-sm focus:ring-blue-500 focus:outline-none"
                      />
                      <span className={`text-sm text-slate-600 ${sub.isCompleted ? 'line-through text-slate-400' : ''}`}>
                        {sub.title}
                      </span>
                    </label>
                    <button
                      onClick={() => handleDeleteSubtask(sub.id)}
                      className="p-1 rounded-md hover:bg-rose-50 text-slate-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 hover:opacity-100 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}

                {subtasks.length === 0 && (
                  <p className="text-xs text-slate-400 italic text-center py-4">
                    Nema kreiranih podzadataka. Iskoristite "AI Pomogni" za automatsko razbijanje posla.
                  </p>
                )}
              </div>

              {/* Add Subtask Form */}
              <form onSubmit={handleAddSubtask} className="flex gap-2">
                <input
                  type="text"
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  placeholder="Dodaj novu stavku..."
                  className="flex-1 text-xs text-slate-600 border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 hover:bg-white focus:ring-1 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-colors"
                />
                <button
                  type="submit"
                  className="bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 rounded-lg p-2 transition-all flex items-center justify-center"
                >
                  <Plus size={14} />
                </button>
              </form>
            </div>

            {/* Comments Section */}
            <div className="border-t border-slate-100 pt-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <MessageSquare size={16} className="text-slate-500" />
                <span className="text-sm font-semibold text-slate-700 font-display">
                  Komentari i Prepiska ({comments.length})
                </span>
              </div>

              {/* Add Comment Form */}
              <form onSubmit={handleAddComment} className="space-y-2.5 bg-slate-50 border border-slate-200/80 p-3.5 rounded-xl">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                      Piši kao:
                    </span>
                    <select
                      value={commentAuthor}
                      onChange={(e) => setCommentAuthor(e.target.value)}
                      className="text-xs font-bold text-indigo-700 bg-white border border-slate-200 rounded px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="Slaviša">Slaviša (JD)</option>
                      <option value="Marko">Marko (MK)</option>
                      <option value="Ana">Ana (AS)</option>
                    </select>
                  </div>
                  <span className="text-[9px] text-slate-400 font-mono uppercase tracking-widest font-bold">
                    Novi komentar
                  </span>
                </div>

                <div className="relative">
                  <textarea
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    placeholder="Unesite komentar ili napomenu..."
                    rows={2}
                    className="w-full text-xs text-slate-600 border border-slate-200 rounded-lg p-2.5 pr-10 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none resize-none bg-white transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={!newCommentText.trim()}
                    className="absolute right-2 bottom-3 p-1.5 rounded-md bg-indigo-50 text-indigo-600 hover:bg-indigo-100 hover:text-indigo-700 disabled:opacity-40 disabled:hover:bg-indigo-50 disabled:hover:text-indigo-600 transition-colors"
                  >
                    <Send size={13} />
                  </button>
                </div>
              </form>

              {/* Comments List */}
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {comments.map((comm) => (
                  <div key={comm.id} className="group flex gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                    <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-[10px] text-white font-bold shadow-xs bg-indigo-500">
                      {comm.author.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-700">{comm.author}</span>
                          <span className="text-[10px] text-slate-400">
                            {new Date(comm.createdAt).toLocaleDateString('sr-RS', {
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
                          className="p-1 rounded text-slate-300 hover:text-rose-600 hover:bg-rose-50 opacity-0 group-hover:opacity-100 transition-all"
                          title="Obriši komentar"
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
                    Nema komentara na ovom zadatku. Započnite diskusiju sa timom iznad!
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
                <span className="text-xs font-bold uppercase tracking-wider font-display">Pametni PM Asistent</span>
              </div>
              <p className="text-slate-600 text-xs leading-relaxed">
                Neka AI automatski dekomponuje ovaj zadatak na tehničke podzadatke, odredi adekvatan Story Points, proceni težinu i doda tagove.
              </p>
              
              <button
                type="button"
                onClick={handleAIBreakdown}
                disabled={isAILoading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-xs font-medium py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5 shadow-sm transition-all animate-glow disabled:cursor-not-allowed"
              >
                <Sparkles size={14} className={isAILoading ? "animate-spin" : ""} />
                {isAILoading ? 'Analiziram i dekomponujem...' : 'AI Pomogni'}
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
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider font-display">Svojstva Kartice</h4>

              {/* Story Points */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Story Points (1, 2, 3, 5, 8)</label>
                <select
                  value={storyPoints}
                  onChange={(e) => {
                    const val = e.target.value === '' ? '' : Number(e.target.value);
                    setStoryPoints(val);
                    onUpdateCard(card.id, { storyPoints: val === '' ? null : val });
                  }}
                  className="w-full text-xs text-slate-600 border border-slate-200 rounded-lg p-2 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">Nedefinisano</option>
                  <option value="1">1 SP (Veoma jednostavno)</option>
                  <option value="2">2 SP (Jednostavno)</option>
                  <option value="3">3 SP (Srednje)</option>
                  <option value="5">5 SP (Kompleksno)</option>
                  <option value="8">8 SP (Veoma kompleksno)</option>
                </select>
              </div>

              {/* Težina */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Težina (Difficulty)</label>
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
                      className={`flex-1 text-[10px] font-semibold py-1.5 px-2 rounded-md border text-center transition-all ${
                        difficulty === diff
                          ? diff === 'Easy'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : diff === 'Medium'
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'bg-rose-600 text-white border-rose-600'
                          : 'bg-white text-slate-500 hover:bg-slate-50 border-slate-200'
                      }`}
                    >
                      {diff === 'Easy' ? 'Lako' : diff === 'Medium' ? 'Srednje' : 'Teško'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Due Date */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                  <Calendar size={13} /> Rok (Due Date)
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

              {/* RACI Roles Section */}
              <div className="space-y-3 bg-slate-50 border border-slate-100 rounded-xl p-3.5 dark:bg-slate-800/50 dark:border-slate-700/50">
                <div className="flex items-center gap-1.5 border-b border-slate-200/60 pb-1.5 dark:border-slate-700/60">
                  <User size={13} className="text-slate-500" />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 font-display">RACI Matrica</span>
                </div>

                {/* Responsible (R) */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">R - Odgovoran (Responsible)</span>
                    <span className="text-[9px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-400 px-1 rounded font-mono font-bold">Izvršava</span>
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
                    <option value="">Niko (Nedodeljeno)</option>
                    {(members || []).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Accountable (A) */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">A - Nosilac (Accountable)</span>
                    <span className="text-[9px] bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-400 px-1 rounded font-mono font-bold">Odgovara</span>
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
                    <option value="">Niko (Nedodeljeno)</option>
                    {(members || []).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Consulted (C) */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">C - Konsultovan (Consulted)</span>
                    <span className="text-[9px] bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-400 px-1 rounded font-mono font-bold">Savetuje</span>
                  </div>
                  <div className="max-h-24 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 space-y-1 bg-white dark:bg-slate-800">
                    {(members || []).length === 0 ? (
                      <span className="text-[10px] text-slate-400 italic">Nema članova na tabli</span>
                    ) : (
                      (members || []).map((m) => {
                        const checked = consultedIds.includes(m.id);
                        return (
                          <label key={m.id} className="flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300 text-xs hover:bg-slate-50 dark:hover:bg-slate-700/50 p-1 rounded transition-colors select-none">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                const newVal = checked 
                                  ? consultedIds.filter(id => id !== m.id)
                                  : [...consultedIds, m.id];
                                setConsultedIds(newVal);
                                onUpdateCard(card.id, { consultedIds: newVal });
                              }}
                              className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="truncate">{m.name}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Informed (I) */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">I - Informisan (Informed)</span>
                    <span className="text-[9px] bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-400 px-1 rounded font-mono font-bold">Informiše se</span>
                  </div>
                  <div className="max-h-24 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-lg p-1.5 space-y-1 bg-white dark:bg-slate-800">
                    {(members || []).length === 0 ? (
                      <span className="text-[10px] text-slate-400 italic">Nema članova na tabli</span>
                    ) : (
                      (members || []).map((m) => {
                        const checked = informedIds.includes(m.id);
                        return (
                          <label key={m.id} className="flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300 text-xs hover:bg-slate-50 dark:hover:bg-slate-700/50 p-1 rounded transition-colors select-none">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                const newVal = checked 
                                  ? informedIds.filter(id => id !== m.id)
                                  : [...informedIds, m.id];
                                setInformedIds(newVal);
                                onUpdateCard(card.id, { informedIds: newVal });
                              }}
                              className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="truncate">{m.name}</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Procenat Izvršenja */}
              <div className="space-y-1.5 p-3 bg-slate-50 border border-slate-100 rounded-xl">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-700 font-display">Procenat izvršenja</label>
                  <span className="text-xs font-bold text-indigo-600 font-mono">
                    {subtasks.length > 0 
                      ? `${Math.round((subtasks.filter(s => s.isCompleted).length / subtasks.length) * 100)}%`
                      : `${manualProgress}%`
                    }
                  </span>
                </div>
                
                {subtasks.length > 0 ? (
                  <div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-indigo-600 transition-all duration-300"
                        style={{ width: `${(subtasks.filter(s => s.isCompleted).length / subtasks.length) * 100}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-slate-400 font-medium mt-1 block leading-tight">
                      * Izračunato automatski na osnovu završenih podzadataka.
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
                      className="w-full accent-indigo-600 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer"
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
                <label className="text-xs font-medium text-slate-600">Oznake (Tags)</label>
                
                {/* Current tags */}
                <div className="flex flex-wrap gap-1">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] font-mono font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded flex items-center gap-1 group transition-colors cursor-pointer"
                      onClick={() => handleRemoveTag(tag)}
                    >
                      {tag}
                      <X size={8} className="text-slate-400 group-hover:text-slate-600 shrink-0" />
                    </span>
                  ))}
                  {tags.length === 0 && <span className="text-[10px] text-slate-400 italic">Bez oznaka</span>}
                </div>

                {/* Add Tag */}
                <form onSubmit={handleAddTag} className="flex gap-1">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    placeholder="Novi tag..."
                    className="flex-1 text-xs text-slate-600 border border-slate-200 rounded-lg px-2 py-1.5 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 rounded-lg px-2.5 text-xs font-medium"
                  >
                    Dodaj
                  </button>
                </form>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="pt-6 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  triggerConfirm({
                    title: 'Obriši karticu',
                    message: `Da li ste sigurni da želite da trajno obrišete karticu "${card.title}"? Ova akcija je nepovratna.`,
                    confirmText: 'Obriši karticu',
                    isDestructive: true,
                    onConfirm: () => {
                      onDeleteCard(card.id);
                    }
                  });
                }}
                className="w-full py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-medium rounded-lg flex items-center justify-center gap-1.5 transition-all"
              >
                <Trash2 size={14} />
                Obriši Karticu
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
