import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Trello,
  List,
  AlertTriangle,
  CheckCircle2,
  Upload
} from 'lucide-react';
import {
  Board as BoardType,
  Column as ColumnType,
  Card as CardType,
  Subtask,
  TeamMember
} from '../../types.ts';
import Column from '../Column.tsx';
import { TableView } from '../TableView.tsx';

interface DeliveryBoardViewProps {
  boards: BoardType[];
  selectedBoardId: string;
  onSelectBoard: (boardId: string) => void;
  onCreateBoard: (name: string) => Promise<void>;
  columns: ColumnType[];
  cards: CardType[];
  subtasks: Subtask[];
  members: TeamMember[];
  onAddColumn: (name: string) => Promise<void>;
  onRenameColumn: (columnId: string, name: string) => Promise<void>;
  onDeleteColumn: (columnId: string) => Promise<void>;
  onAddCard: (columnId: string, title: string) => Promise<void>;
  onUpdateCard: (cardId: string, updates: Partial<CardType>) => Promise<void>;
  onMoveCard: (cardId: string, destColumnId: string, destIndex?: number) => Promise<void>;
  onDeleteCard: (cardId: string) => Promise<void>;
  onOpenCardDetails: (card: CardType) => void;
  onOpenBulkImport: () => void;
}

export const DeliveryBoardView: React.FC<DeliveryBoardViewProps> = ({
  boards,
  selectedBoardId,
  onSelectBoard,
  onCreateBoard,
  columns,
  cards,
  subtasks,
  members,
  onAddColumn,
  onRenameColumn,
  onDeleteColumn,
  onAddCard,
  onUpdateCard,
  onMoveCard,
  onDeleteCard,
  onOpenCardDetails,
  onOpenBulkImport
}) => {
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [memberFilter, setMemberFilter] = useState<string>('ALL');
  const [newColName, setNewColName] = useState('');
  const [isAddingCol, setIsAddingCol] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [isAddingBoard, setIsAddingBoard] = useState(false);

  const filteredCards = useMemo(() => {
    return cards.filter(c => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          c.title.toLowerCase().includes(q) ||
          (c.taskId || '').toLowerCase().includes(q) ||
          (c.stream || '').toLowerCase().includes(q) ||
          (c.description || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      if (priorityFilter !== 'ALL' && c.priority !== priorityFilter) return false;
      if (memberFilter !== 'ALL') {
        const matchesMember =
          c.responsibleId === memberFilter ||
          c.accountableId === memberFilter ||
          (c.consultedIds || []).includes(memberFilter);
        if (!matchesMember) return false;
      }
      return true;
    });
  }, [cards, searchQuery, priorityFilter, memberFilter]);

  // WIP Limit Discipline Check (C03 & D02)
  const wipStats = useMemo(() => {
    const inProgressCols = columns.filter(col => {
      const n = col.name.toLowerCase();
      return n.includes('progress') || n.includes('diagnostics') || n.includes('review') || n.includes('qa');
    });
    const inProgressIds = new Set(inProgressCols.map(c => c.id));
    const wipCount = cards.filter(c => inProgressIds.has(c.columnId)).length;
    const wipThreshold = Math.max(3, members.length * 2);

    const lastCol = columns[columns.length - 1];
    const donePendingD02 = lastCol
      ? cards.filter(c => c.columnId === lastCol.id && !c.acceptanceStatus)
      : [];

    return { wipCount, wipThreshold, isHighWip: wipCount > wipThreshold, donePendingD02 };
  }, [columns, cards, members.length]);

  const activeBoard = boards.find(b => b.id === selectedBoardId);

  return (
    <div className="space-y-4 h-full flex flex-col">
      {/* Header Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select Board"
            value={selectedBoardId}
            onChange={e => onSelectBoard(e.target.value)}
            className="px-3 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-display"
          >
            {boards.map(b => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>

          {isAddingBoard ? (
            <form
              onSubmit={async e => {
                e.preventDefault();
                if (!newBoardName.trim()) return;
                await onCreateBoard(newBoardName.trim());
                setNewBoardName('');
                setIsAddingBoard(false);
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={newBoardName}
                onChange={e => setNewBoardName(e.target.value)}
                placeholder="New board name..."
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                autoFocus
              />
              <button type="submit" className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white cursor-pointer">
                Add
              </button>
              <button type="button" onClick={() => setIsAddingBoard(false)} className="px-2 py-1.5 text-xs text-slate-500 cursor-pointer">
                Cancel
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setIsAddingBoard(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Plus size={13} />
              <span>Board</span>
            </button>
          )}

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{filteredCards.length} cards</span>
            <span aria-hidden="true">·</span>
            <span className={wipStats.isHighWip ? 'text-amber-600 dark:text-amber-400 font-medium inline-flex items-center gap-1' : ''}>
              {wipStats.isHighWip && <AlertTriangle size={12} />}
              WIP: {wipStats.wipCount} / {wipStats.wipThreshold}
            </span>
          </div>
        </div>

        {/* Right Controls: Filters + Mode Switch + Import */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search cards or IDs..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 w-44"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Priorities</option>
            <option value="P0">P0 (Must)</option>
            <option value="P1">P1 (Should)</option>
            <option value="P2">P2 (Could)</option>
            <option value="P3">P3 (Low)</option>
          </select>

          <select
            value={memberFilter}
            onChange={e => setMemberFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Members</option>
            {members.map(m => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenBulkImport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Upload size={13} />
            <span>Import JSON</span>
          </button>

          <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Trello size={13} />
              <span>Kanban</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <List size={13} />
              <span>Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* D02 Preliminary Acceptance Banner (when completed cards await review) */}
      {wipStats.donePendingD02.length > 0 && (
        <div className="px-4 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <CheckCircle2 size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>
              <strong>D02 Daily Acceptance:</strong> {wipStats.donePendingD02.length} completed card(s) in final column ready for PM preliminary review.
            </span>
          </div>
          <button
            type="button"
            onClick={async () => {
              for (const c of wipStats.donePendingD02.slice(0, 10)) {
                await onUpdateCard(c.id, { acceptanceStatus: 'preliminary_approved' });
              }
            }}
            className="px-3 py-1 text-xs font-medium rounded-md bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer whitespace-nowrap"
          >
            Approve Completed (D02)
          </button>
        </div>
      )}

      {/* Main Board Surface */}
      {viewMode === 'kanban' ? (
        <div className="flex-1 overflow-x-auto pb-4">
          <div className="flex items-start gap-4 min-h-[480px]">
            {columns.map(col => (
              <Column
                key={col.id}
                column={col}
                cards={filteredCards.filter(c => c.columnId === col.id)}
                onAddCard={onAddCard}
                onRenameColumn={onRenameColumn}
                onDeleteColumn={onDeleteColumn}
                onMoveCard={(cardId, destColId) => onMoveCard(cardId, destColId)}
                onOpenCardDetails={onOpenCardDetails}
                members={members}
              />
            ))}

            {/* Add Column */}
            <div className="w-72 shrink-0">
              {isAddingCol ? (
                <form
                  onSubmit={async e => {
                    e.preventDefault();
                    if (!newColName.trim()) return;
                    await onAddColumn(newColName.trim());
                    setNewColName('');
                    setIsAddingCol(false);
                  }}
                  className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                >
                  <input
                    type="text"
                    value={newColName}
                    onChange={e => setNewColName(e.target.value)}
                    placeholder="Column title..."
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    autoFocus
                  />
                  <div className="flex items-center gap-2">
                    <button type="submit" className="px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white cursor-pointer">
                      Add Column
                    </button>
                    <button type="button" onClick={() => setIsAddingCol(false)} className="px-2 py-1.5 text-xs text-slate-500 cursor-pointer">
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsAddingCol(true)}
                  className="w-full py-3 px-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:border-slate-400 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Add Column</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <TableView
            cards={filteredCards}
            columns={columns}
            subtasks={subtasks}
            members={members}
            onOpenCardDetails={onOpenCardDetails}
            onUpdateCard={onUpdateCard}
            onMoveCard={(cardId, destColId, idx) => onMoveCard(cardId, destColId, idx)}
            onDeleteCard={onDeleteCard}
            onAddCard={onAddCard}
            boardName={activeBoard?.name}
          />
        </div>
      )}
    </div>
  );
};
