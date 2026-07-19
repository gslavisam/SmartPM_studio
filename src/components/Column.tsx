import { useState, FormEvent, DragEvent } from 'react';
import { Column as ColumnType, Card as CardType, TeamMember } from '../types.js';
import Card from './Card.tsx';
import { Plus, MoreHorizontal, Trash2, Edit2, X, Check } from 'lucide-react';
import { motion } from 'motion/react';

interface ColumnProps {
  key?: string | number;
  column: ColumnType;
  cards: CardType[];
  onAddCard: (columnId: string, title: string) => Promise<void>;
  onRenameColumn: (columnId: string, name: string) => Promise<void>;
  onDeleteColumn: (columnId: string) => Promise<void>;
  onMoveCard: (cardId: string, destColumnId: string) => Promise<void>;
  onOpenCardDetails: (card: CardType) => void;
  members?: TeamMember[];
}

export default function Column({
  column,
  cards,
  onAddCard,
  onRenameColumn,
  onDeleteColumn,
  onMoveCard,
  onOpenCardDetails,
  members = []
}: ColumnProps) {
  const [isAddingCard, setIsAddingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState('');
  
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editedTitle, setEditedTitle] = useState(column.name);

  const [isDragOver, setIsDragOver] = useState(false);

  const handleAddCardSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCardTitle.trim()) return;
    await onAddCard(column.id, newCardTitle.trim());
    setNewCardTitle('');
    setIsAddingCard(false);
  };

  const handleSaveTitle = async () => {
    if (!editedTitle.trim()) return;
    setIsEditingTitle(false);
    await onRenameColumn(column.id, editedTitle.trim());
  };

  // HTML5 Drag and Drop events for drops on columns
  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = async (e: DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const cardId = e.dataTransfer.getData('text/plain');
    const sourceColumnId = e.dataTransfer.getData('sourceColumnId');
    if (cardId && sourceColumnId !== column.id) {
      await onMoveCard(cardId, column.id);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`bg-slate-50 border border-slate-200/80 rounded-2xl w-72 flex flex-col shrink-0 overflow-hidden transition-all max-h-[80vh] ${
        isDragOver ? 'ring-2 ring-indigo-500/50 bg-indigo-50/20 border-indigo-200' : ''
      }`}
    >
      {/* Column Header */}
      <div className="p-4 flex items-center justify-between border-b border-slate-200/50 bg-slate-50">
        {isEditingTitle ? (
          <div className="flex items-center gap-1.5 w-full">
            <input
              type="text"
              value={editedTitle}
              onChange={(e) => setEditedTitle(e.target.value)}
              className="text-sm font-bold text-slate-800 bg-white border border-slate-300 rounded px-2 py-0.5 w-full focus:outline-none focus:ring-1 focus:ring-indigo-500"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveTitle();
                if (e.key === 'Escape') {
                  setEditedTitle(column.name);
                  setIsEditingTitle(false);
                }
              }}
            />
            <button
              onClick={handleSaveTitle}
              className="p-1 text-emerald-600 hover:bg-slate-200 rounded transition-colors"
            >
              <Check size={14} />
            </button>
            <button
              onClick={() => {
                setEditedTitle(column.name);
                setIsEditingTitle(false);
              }}
              className="p-1 text-slate-400 hover:bg-slate-200 rounded transition-colors"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <h3
                onClick={() => setIsEditingTitle(true)}
                className="text-sm font-bold text-slate-800 font-display cursor-pointer hover:text-indigo-600 transition-colors"
              >
                {column.name}
              </h3>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-slate-200/60 text-slate-600 rounded-full">
                {cards.length}
              </span>
            </div>
            
            <button
              onClick={() => {
                onDeleteColumn(column.id);
              }}
              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
            >
              <Trash2 size={13} />
            </button>
          </>
        )}
      </div>

      {/* Cards Scrollable List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[150px]">
        {cards.map((card) => (
          <Card
            key={card.id}
            card={card}
            columnId={column.id}
            onOpenDetails={() => onOpenCardDetails(card)}
            members={members}
          />
        ))}

        {cards.length === 0 && !isAddingCard && (
          <div className="text-center py-8 text-xs text-slate-400 italic">
            Prevucite kartice ovde
          </div>
        )}
      </div>

      {/* Add Card Area */}
      <div className="p-3 border-t border-slate-200/50 bg-slate-50">
        {isAddingCard ? (
          <form onSubmit={handleAddCardSubmit} className="space-y-2">
            <input
              type="text"
              value={newCardTitle}
              onChange={(e) => setNewCardTitle(e.target.value)}
              placeholder="Unesite naslov kartice..."
              className="w-full text-xs text-slate-700 bg-white border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              autoFocus
            />
            <div className="flex gap-1.5 justify-end">
              <button
                type="button"
                onClick={() => setIsAddingCard(false)}
                className="text-xs font-semibold px-3 py-1.5 text-slate-500 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Otkaži
              </button>
              <button
                type="submit"
                className="text-xs font-semibold px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors shadow-sm"
              >
                Dodaj
              </button>
            </div>
          </form>
        ) : (
          <button
            onClick={() => setIsAddingCard(true)}
            className="w-full text-xs font-semibold text-slate-500 hover:text-slate-700 flex items-center justify-center gap-1 py-1.5 hover:bg-slate-200/50 rounded-lg transition-all border border-dashed border-slate-200 hover:border-slate-300"
          >
            <Plus size={14} />
            Dodaj karticu
          </button>
        )}
      </div>
    </div>
  );
}
