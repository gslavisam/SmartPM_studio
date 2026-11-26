import { useState, useEffect, DragEvent } from 'react';
import { Card as CardType, Subtask, TeamMember } from '../types.js';
import { Calendar, CheckSquare, MessageSquare, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

interface CardProps {
  key?: string | number;
  card: CardType;
  columnId: string;
  onOpenDetails: () => void;
  members?: TeamMember[];
}

export default function Card({ card, columnId, onOpenDetails, members = [] }: CardProps) {
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [comments, setComments] = useState<any[]>([]);
  const [isDragging, setIsDragging] = useState(false);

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
      console.error('Error fetching card subtasks in card list:', err);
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
      console.error('Error fetching card comments in card list:', err);
    }
  };

  const completedSubtasks = subtasks.filter(s => s.isCompleted).length;
  const totalSubtasks = subtasks.length;
  const progressPercent = totalSubtasks > 0 
    ? Math.round((completedSubtasks / totalSubtasks) * 100) 
    : (card.progress || 0);

  const getDifficultyColor = (diff: CardType['difficulty']) => {
    switch (diff) {
      case 'Easy': return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-100 dark:border-emerald-800/60';
      case 'Medium': return 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-100 dark:border-amber-800/60';
      case 'Hard': return 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-100 dark:border-rose-800/60';
      default: return 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-100 dark:border-slate-700';
    }
  };

  // Drag-and-Drop Handlers
  const handleDragStart = (e: DragEvent) => {
    setIsDragging(true);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', card.id);
    e.dataTransfer.setData('sourceColumnId', columnId);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  // Format Due Date beautifully
  const formatDueDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
  };

  return (
    <motion.div
      layoutId={card.id}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={onOpenDetails}
      className={`bg-white dark:bg-slate-900 rounded-xl border p-4 shadow-sm hover:shadow-md transition-all duration-200 cursor-grab active:cursor-grabbing group border-slate-200/80 dark:border-slate-800 relative select-none ${
        isDragging ? 'opacity-40 border-dashed border-indigo-400 bg-slate-50/50 dark:bg-slate-800/50 scale-95' : 'hover:border-slate-300 dark:hover:border-slate-700'
      }`}
    >
      {/* Top Section: Difficulty Badge & Story Points */}
      <div className="flex justify-between items-center mb-2.5">
        <div className="flex gap-1.5 items-center">
          {card.difficulty && (
            <span className={`text-[10px] font-semibold border px-2 py-0.5 rounded-md ${getDifficultyColor(card.difficulty)}`}>
              {card.difficulty === 'Easy' ? 'Easy' : card.difficulty === 'Medium' ? 'Medium' : 'Hard'}
            </span>
          )}
          {card.storyPoints !== null && (
            <span className="text-[10px] font-mono font-medium px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800/60 rounded-md tabular-nums">
              {card.storyPoints} SP
            </span>
          )}
        </div>

        {/* RACI Avatars & AI Assist Quick Button */}
        <div className="flex items-center gap-1.5">
          <div className="flex -space-x-1 items-center">
            {(() => {
              const rMember = members.find(m => m.id === card.responsibleId);
              const aMember = members.find(m => m.id === card.accountableId);
              const rInitials = rMember ? rMember.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : null;
              const aInitials = aMember ? aMember.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : null;
              
              return (
                <>
                  {rMember && (
                    <div 
                      title={`Responsible (R): ${rMember.name}`}
                      className="w-5 h-5 rounded-full bg-emerald-500 text-white text-[8px] font-bold border border-white flex items-center justify-center cursor-help select-none"
                    >
                      {rInitials}
                    </div>
                  )}
                  {aMember && (
                    <div 
                      title={`Accountable (A): ${aMember.name}`}
                      className="w-5 h-5 rounded-full bg-blue-500 text-white text-[8px] font-bold border border-white flex items-center justify-center cursor-help select-none"
                    >
                      {aInitials}
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          {/* AI Assist Quick Indicator/Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetails();
            }}
            title="AI Assist: Click to decompose task into subtasks using Gemini AI"
            className="p-1 rounded-md bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-300 hover:text-indigo-700 transition-all opacity-80 hover:opacity-100 flex items-center gap-0.5 text-[9px] font-bold font-mono"
          >
            <Sparkles size={11} />
            <span className="hidden group-hover:inline">AI Assist</span>
          </button>
        </div>
      </div>

      {/* Card Title */}
      <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100 font-display line-clamp-2 leading-snug mb-1.5 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
        {card.title}
      </h4>

      {/* Card Description (truncated) */}
      {card.description && (
        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mb-3">
          {card.description}
        </p>
      )}

      {/* Tags & Strategic Badges Section */}
      {(card.tags.length > 0 || card.phaseId || card.stream) && (
        <div className="flex flex-wrap gap-1.5 mb-3.5">
          {card.phaseId && (
            <span className="text-[9px] font-mono font-bold bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 px-1.5 py-0.5 rounded-sm flex items-center gap-0.5">
              <span>Phase {card.phaseId.replace('p', '')}</span>
            </span>
          )}
          {card.stream && (
            <span className="text-[9px] font-mono font-semibold bg-violet-50 dark:bg-violet-950/50 border border-violet-200/80 dark:border-violet-800/60 text-violet-700 dark:text-violet-300 px-1.5 py-0.5 rounded-sm">
              {card.stream}
            </span>
          )}
          {card.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="text-[9px] font-mono font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded-sm"
            >
              {tag}
            </span>
          ))}
          {card.tags.length > 3 && (
            <span className="text-[9px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-1.5 py-0.5 rounded-sm">
              +{card.tags.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Bottom section: Due date & Checklist Progress */}
      <div className="flex justify-between items-center pt-2.5 border-t border-slate-100 dark:border-slate-800 text-slate-400">
        {/* Due Date */}
        {card.dueDate ? (
          <div className="flex items-center gap-1 text-[10px] bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 px-1.5 py-0.5 rounded-md font-medium text-slate-500 dark:text-slate-400">
            <Calendar size={11} className="text-slate-400" />
            <span>{formatDueDate(card.dueDate)}</span>
          </div>
        ) : (
          <div className="w-1" />
        )}

        <div className="flex items-center gap-1.5">
          {/* Comments Count */}
          {comments.length > 0 && (
            <div className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-300 bg-indigo-50/50 dark:bg-indigo-950/50 border border-indigo-100/35 dark:border-indigo-800/50 px-1.5 py-0.5 rounded-md">
              <MessageSquare size={11} className="text-indigo-500 dark:text-indigo-400" />
              <span className="font-mono font-medium text-indigo-700 dark:text-indigo-300">{comments.length}</span>
            </div>
          )}

          {/* Subtask progress count or manual progress percentage */}
          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 px-1.5 py-0.5 rounded-md">
            {totalSubtasks > 0 ? (
              <>
                <CheckSquare size={11} className={completedSubtasks === totalSubtasks ? "text-emerald-500" : "text-slate-400"} />
                <span className={`font-mono font-medium ${completedSubtasks === totalSubtasks ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : ''}`}>
                  {progressPercent}%
                </span>
              </>
            ) : (
              <>
                <div className={`w-1.5 h-1.5 rounded-full ${progressPercent === 100 ? 'bg-emerald-500' : progressPercent > 0 ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-600'}`} />
                <span className="font-mono font-medium">
                  {progressPercent}%
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Absolute bottom progress bar */}
      {progressPercent > 0 && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-100 dark:bg-slate-800 rounded-b-xl overflow-hidden">
          <div 
            className={`h-full transition-all duration-300 ${progressPercent === 100 ? 'bg-emerald-500' : 'bg-indigo-500'}`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      )}
    </motion.div>
  );
}
