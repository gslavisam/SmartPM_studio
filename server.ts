import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { readDb, writeDb, DEFAULT_TEAM_MEMBERS, resetToDefault } from './src/server/db.js';
import { Project, Board, Column, Card, Subtask, AppNotification, SpecDocument, P3Workspace } from './src/types.js';
import { createInitialP3Workspace } from './src/data/p3Methodology.js';
import { runP3AiAssist } from './src/server/services/p3AiService.js';
import {
  parseMeetingMinutes,
  generateProjectPlan,
  generateSor,
  generateStatusReport,
  compileProjectDocument
} from './src/server/services/pmoAiService.js';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Initialize Google GenAI SDK Helper with dynamic key handling
function getGenAiClient() {
  const currentApiKey = process.env.GEMINI_API_KEY;
  if (!currentApiKey) return null;
  return new GoogleGenAI({
    apiKey: currentApiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Helper for generating unique IDs
function generateId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).substring(2, 11)}`;
}

// Helpers for finding boardId for various entities
function getBoardIdForColumn(db: any, columnId: string): string | undefined {
  const col = db.columns.find((c: any) => c.id === columnId);
  return col?.boardId;
}

function getBoardIdForCard(db: any, cardId: string): string | undefined {
  const card = db.cards.find((c: any) => c.id === cardId);
  if (!card) return undefined;
  return getBoardIdForColumn(db, card.columnId);
}

// Helper for notification persistence
function logNotification(message: string, type: 'create' | 'update' | 'delete' | 'raci', boardId?: string) {
  try {
    const db = readDb();
    const notification: AppNotification = {
      id: generateId('notif'),
      message,
      createdAt: new Date().toISOString(),
      type,
      boardId,
      read: false
    };
    db.notifications = db.notifications || [];
    db.notifications.unshift(notification); // Add to beginning
    if (db.notifications.length > 100) {
      db.notifications = db.notifications.slice(0, 100);
    }
    writeDb(db);
  } catch (error) {
    console.error('Error logging notification:', error);
  }
}

// ============================================================================
// API ROUTES FOR PROJECT (CRUD)
// ============================================================================

// --- PROJECT ENDPOINTS ---
app.get('/api/projects', (req, res) => {
  try {
    const db = readDb();
    res.json(db.projects || []);
  } catch (error: any) {
    res.status(500).json({ error: 'Error reading projects' });
  }
});

app.post('/api/projects', (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name || typeof name !== 'string') {
      return res.status(400).json({ error: 'Project name is required' });
    }
    const db = readDb();
    const newProject: Project = {
      id: generateId('p'),
      name: name.trim(),
      description: description ? description.trim() : '',
      createdAt: new Date().toISOString()
    };
    db.projects = db.projects || [];
    db.projects.push(newProject);

    // Create default Sprint board for newly created project
    const defaultBoard: Board = {
      id: generateId('b'),
      projectId: newProject.id,
      name: '📋 Sprint & Tasks',
      createdAt: new Date().toISOString(),
      members: DEFAULT_TEAM_MEMBERS
    };
    db.boards.push(defaultBoard);

    const defaultCols = ['Backlog', 'To Do', 'In Progress', 'Done'];
    defaultCols.forEach((colName, index) => {
      const newCol: Column = {
        id: generateId('col'),
        boardId: defaultBoard.id,
        name: colName,
        position: index,
        createdAt: new Date().toISOString()
      };
      db.columns.push(newCol);
    });

    writeDb(db);
    logNotification(`Created new project "${newProject.name}"`, 'create');
    res.status(201).json({ project: newProject, defaultBoard });
  } catch (error: any) {
    res.status(500).json({ error: 'Error creating project' });
  }
});

// --- UNIFIED WORKSPACE & FULL BOARD ENDPOINTS (ULTRA-FAST PREFETCHING) ---
app.get('/api/workspace-data', (req, res) => {
  try {
    const db = readDb();
    res.json({
      projects: db.projects || [],
      boards: db.boards || [],
      columns: db.columns || [],
      cards: db.cards || [],
      subtasks: db.subtasks || [],
      specs: db.specs || []
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error reading workspace data' });
  }
});

app.get('/api/boards/:id/full', (req, res) => {
  try {
    const { id } = req.params;
    const db = readDb();
    const board = db.boards.find(b => b.id === id);
    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }
    const columns = (db.columns || [])
      .filter(c => c.boardId === id)
      .sort((a, b) => a.position - b.position);
    const colIds = columns.map(c => c.id);
    const cards = (db.cards || [])
      .filter(c => colIds.includes(c.columnId))
      .sort((a, b) => a.position - b.position);
    const cardIds = cards.map(c => c.id);
    const subtasks = (db.subtasks || []).filter(s => cardIds.includes(s.cardId));

    res.json({
      board,
      columns,
      cards,
      subtasks
    });
  } catch (error: any) {
    res.status(500).json({ error: 'Error reading full board bundle' });
  }
});

// --- BOARD ENDPOINTS ---
app.get('/api/boards', (req, res) => {
  try {
    const db = readDb();
    const { projectId } = req.query;
    if (projectId) {
      const filtered = db.boards.filter(b => b.projectId === projectId);
      return res.json(filtered);
    }
    res.json(db.boards);
  } catch (error: any) {
    res.status(500).json({ error: 'Error reading boards' });
  }
});

app.post('/api/boards', (req, res) => {
  try {
    const { name, template, projectId } = req.body;
    if (!name || typeof name !== 'string') {
      return res.status(400).json({ error: 'Board name is required' });
    }
    const db = readDb();
    const newBoard: Board = {
      id: generateId('b'),
      projectId: projectId || 'p1',
      name: name.trim(),
      createdAt: new Date().toISOString(),
      members: DEFAULT_TEAM_MEMBERS
    };
    db.boards.push(newBoard);

    // Automatic column creation based on template
    let defaultCols = ['Backlog', 'To Do', 'In Progress', 'Done'];
    if (template === 'backlog') {
      defaultCols = ['💡 Raw Ideas', '🔍 Analysis & Triage', '📌 Approved Requirements', '🚀 Ready for Sprint'];
    } else if (template === 'bugs') {
      defaultCols = ['🚨 Reported Bugs', '🔬 Diagnostics', '🛠️ In Progress (Fix)', '✅ QA Verification', '🎉 Resolved'];
    } else if (template === 'raci') {
      defaultCols = ['👤 R - Responsible (Executors)', '👑 A - Accountable (Owners)', '💬 C - Consulted', '📢 I - Informed'];
    }

    defaultCols.forEach((colName, index) => {
      const newCol: Column = {
        id: generateId('col'),
        boardId: newBoard.id,
        name: colName,
        position: index,
        createdAt: new Date().toISOString()
      };
      db.columns.push(newCol);
    });

    writeDb(db);
    logNotification(`Created new board "${newBoard.name}"`, 'create', newBoard.id);
    res.status(201).json(newBoard);
  } catch (error: any) {
    res.status(500).json({ error: 'Error creating board' });
  }
});

app.delete('/api/boards/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = readDb();
    const boardToDelete = db.boards.find(b => b.id === id);
    if (boardToDelete) {
      logNotification(`Board "${boardToDelete.name}" was permanently deleted`, 'delete', id);
    }
    db.boards = db.boards.filter(b => b.id !== id);
    // Cascade delete columns, cards, and subtasks
    const colsToDelete = db.columns.filter(c => c.boardId === id).map(c => c.id);
    db.columns = db.columns.filter(c => c.boardId !== id);
    
    const cardsToDelete = db.cards.filter(c => colsToDelete.includes(c.columnId)).map(c => c.id);
    db.cards = db.cards.filter(c => !colsToDelete.includes(c.columnId));
    db.subtasks = db.subtasks.filter(s => !cardsToDelete.includes(s.cardId));

    writeDb(db);
    res.json({ message: 'Board successfully deleted' });
  } catch (error: any) {
    res.status(500).json({ error: 'Error deleting board' });
  }
});

app.put('/api/boards/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, sponsor, budget, description, phases, members } = req.body;
    const db = readDb();
    const boardIndex = db.boards.findIndex(b => b.id === id);
    if (boardIndex === -1) {
      return res.status(404).json({ error: 'Board not found' });
    }

    if (name !== undefined) db.boards[boardIndex].name = name;
    if (sponsor !== undefined) db.boards[boardIndex].sponsor = sponsor;
    if (budget !== undefined) db.boards[boardIndex].budget = budget;
    if (description !== undefined) db.boards[boardIndex].description = description;
    if (phases !== undefined) db.boards[boardIndex].phases = phases;
    if (members !== undefined) db.boards[boardIndex].members = members;

    writeDb(db);
    logNotification(`Updated data for board "${db.boards[boardIndex].name}"`, 'update', id);
    res.json(db.boards[boardIndex]);
  } catch (error: any) {
    res.status(500).json({ error: 'Error updating board' });
  }
});

app.post('/api/boards/:id/members', (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, p3Role, organizationType } = req.body;
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Team member name is required' });
    }
    const db = readDb();
    const board = db.boards.find(b => b.id === id);
    if (!board) {
      return res.status(404).json({ error: 'Board not found' });
    }

    board.members = board.members || [];
    const colors = ['bg-indigo-600', 'bg-emerald-500', 'bg-amber-500', 'bg-blue-600', 'bg-rose-500', 'bg-purple-600', 'bg-teal-600'];
    const randomColor = colors[board.members.length % colors.length];
    const initials = name.trim().split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase();

    const newMember = {
      id: generateId('m'),
      name: name.trim(),
      role: role && typeof role === 'string' && role.trim() ? role.trim() : (p3Role || 'Team Member'),
      p3Role: p3Role || 'Team Member',
      organizationType: organizationType || 'Internal',
      initials: initials || 'N/A',
      color: randomColor
    };

    board.members.push(newMember);
    writeDb(db);
    logNotification(`Added new team member "${newMember.name}" (${newMember.role})`, 'raci', id);
    res.status(201).json(newMember);
  } catch (error: any) {
    res.status(500).json({ error: 'Error adding team member' });
  }
});

// --- COLUMN ENDPOINTS ---
app.get('/api/boards/:boardId/columns', (req, res) => {
  try {
    const { boardId } = req.params;
    const db = readDb();
    const filteredColumns = db.columns
      .filter(c => c.boardId === boardId)
      .sort((a, b) => a.position - b.position);
    res.json(filteredColumns);
  } catch (error: any) {
    res.status(500).json({ error: 'Error reading columns' });
  }
});

app.post('/api/columns', (req, res) => {
  try {
    const { boardId, name } = req.body;
    if (!boardId || !name) {
      return res.status(400).json({ error: 'boardId and name are required' });
    }
    const db = readDb();
    const boardCols = db.columns.filter(c => c.boardId === boardId);
    const newCol: Column = {
      id: generateId('col'),
      boardId,
      name,
      position: boardCols.length,
      createdAt: new Date().toISOString()
    };
    db.columns.push(newCol);
    writeDb(db);
    logNotification(`Created new column "${newCol.name}"`, 'create', boardId);
    res.status(201).json(newCol);
  } catch (error: any) {
    res.status(500).json({ error: 'Error creating column' });
  }
});

app.put('/api/columns/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, position } = req.body;
    const db = readDb();
    const colIndex = db.columns.findIndex(c => c.id === id);
    if (colIndex === -1) {
      return res.status(404).json({ error: 'Column not found' });
    }
    if (name !== undefined) db.columns[colIndex].name = name;
    if (position !== undefined) db.columns[colIndex].position = position;
    const boardId = db.columns[colIndex].boardId;
    writeDb(db);
    logNotification(`Column "${db.columns[colIndex].name}" updated`, 'update', boardId);
    res.json(db.columns[colIndex]);
  } catch (error: any) {
    res.status(500).json({ error: 'Error updating column' });
  }
});

app.delete('/api/columns/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = readDb();
    const colToDelete = db.columns.find(c => c.id === id);
    if (colToDelete) {
      logNotification(`Column "${colToDelete.name}" deleted`, 'delete', colToDelete.boardId);
    }
    db.columns = db.columns.filter(c => c.id !== id);
    const cardsToDelete = db.cards.filter(c => c.columnId === id).map(c => c.id);
    db.cards = db.cards.filter(c => c.columnId !== id);
    db.subtasks = db.subtasks.filter(s => !cardsToDelete.includes(s.cardId));
    writeDb(db);
    res.json({ message: 'Column successfully deleted' });
  } catch (error: any) {
    res.status(500).json({ error: 'Error deleting column' });
  }
});

// --- CARD ENDPOINTS ---
app.get('/api/all-cards', (req, res) => {
  try {
    const db = readDb();
    res.json(db.cards || []);
  } catch (error: any) {
    res.status(500).json({ error: 'Error reading all cards' });
  }
});

app.get('/api/all-columns', (req, res) => {
  try {
    const db = readDb();
    res.json(db.columns || []);
  } catch (error: any) {
    res.status(500).json({ error: 'Error reading all columns' });
  }
});

app.get('/api/columns/:columnId/cards', (req, res) => {
  try {
    const { columnId } = req.params;
    const db = readDb();
    const filteredCards = db.cards
      .filter(c => c.columnId === columnId)
      .sort((a, b) => a.position - b.position);
    res.json(filteredCards);
  } catch (error: any) {
    res.status(500).json({ error: 'Error reading cards' });
  }
});

app.post('/api/cards', (req, res) => {
  try {
    const {
      columnId,
      title,
      description,
      tags,
      dueDate,
      storyPoints,
      difficulty,
      taskId,
      epic,
      sprint,
      priority,
      initiative,
      dod,
      dependencyNote,
      phaseId,
      stream,
      responsibleId,
      accountableId
    } = req.body;
    if (!columnId || !title) {
      return res.status(400).json({ error: 'columnId and title are required' });
    }
    const db = readDb();
    const colCards = db.cards.filter(c => c.columnId === columnId);
    const newCard: Card = {
      id: generateId('card'),
      columnId,
      title,
      description: description || '',
      storyPoints: storyPoints !== undefined ? storyPoints : null,
      difficulty: difficulty || null,
      tags: tags || [],
      dueDate: dueDate || null,
      position: colCards.length,
      createdAt: new Date().toISOString(),
      taskId: taskId || null,
      epic: epic || null,
      sprint: sprint || null,
      priority: priority || null,
      initiative: initiative || null,
      dod: dod || null,
      dependencyNote: dependencyNote || null,
      phaseId: phaseId || null,
      stream: stream || null,
      responsibleId: responsibleId || null,
      accountableId: accountableId || null
    };
    db.cards.push(newCard);
    writeDb(db);
    const boardId = getBoardIdForColumn(db, columnId);
    logNotification(`Created new card "${newCard.title}"`, 'create', boardId);
    res.status(201).json(newCard);
  } catch (error: any) {
    res.status(500).json({ error: 'Error creating card' });
  }
});

app.put('/api/cards/:id', (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const db = readDb();
    const cardIndex = db.cards.findIndex(c => c.id === id);
    if (cardIndex === -1) {
      return res.status(404).json({ error: 'Card not found' });
    }

    const cardBefore = db.cards[cardIndex];
    const oldBoardId = getBoardIdForColumn(db, cardBefore.columnId);
    let newBoardId = oldBoardId;
    if (updates.columnId && updates.columnId !== cardBefore.columnId) {
      newBoardId = getBoardIdForColumn(db, updates.columnId);
    }

    // Compare RACI roles
    let isRaciUpdate = false;
    let raciParts: string[] = [];

    const findMemberName = (mId: string) => {
      const board = db.boards.find(b => b.id === oldBoardId);
      const member = board?.members?.find(m => m.id === mId);
      return member ? member.name : 'None';
    };

    if (updates.responsibleId !== undefined && updates.responsibleId !== cardBefore.responsibleId) {
      isRaciUpdate = true;
      const name = updates.responsibleId ? findMemberName(updates.responsibleId) : 'None';
      raciParts.push(`Responsible (R): ${name}`);
    }
    if (updates.accountableId !== undefined && updates.accountableId !== cardBefore.accountableId) {
      isRaciUpdate = true;
      const name = updates.accountableId ? findMemberName(updates.accountableId) : 'None';
      raciParts.push(`Accountable (A): ${name}`);
    }
    if (updates.consultedIds !== undefined && JSON.stringify(updates.consultedIds) !== JSON.stringify(cardBefore.consultedIds)) {
      isRaciUpdate = true;
      const names = (updates.consultedIds || []).map(findMemberName).join(', ') || 'None';
      raciParts.push(`Consulted (C): ${names}`);
    }
    if (updates.informedIds !== undefined && JSON.stringify(updates.informedIds) !== JSON.stringify(cardBefore.informedIds)) {
      isRaciUpdate = true;
      const names = (updates.informedIds || []).map(findMemberName).join(', ') || 'None';
      raciParts.push(`Informed (I): ${names}`);
    }

    db.cards[cardIndex] = {
      ...db.cards[cardIndex],
      ...updates
    };

    writeDb(db);

    if (newBoardId !== oldBoardId) {
      const oldBoard = db.boards.find(b => b.id === oldBoardId);
      const newBoard = db.boards.find(b => b.id === newBoardId);
      logNotification(`Card "${cardBefore.title}" moved from this board to "${newBoard?.name || 'another board'}"`, 'update', oldBoardId);
      logNotification(`Card "${cardBefore.title}" transferred from board "${oldBoard?.name || 'another board'}"`, 'update', newBoardId);
    } else if (isRaciUpdate) {
      logNotification(`Updated RACI matrix for card "${cardBefore.title}": ${raciParts.join(', ')}`, 'raci', oldBoardId);
    } else {
      const detail = updates.title && updates.title !== cardBefore.title ? ` to "${updates.title}"` : '';
      logNotification(`Updated card "${cardBefore.title}"${detail}`, 'update', oldBoardId);
    }

    res.json(db.cards[cardIndex]);
  } catch (error: any) {
    res.status(500).json({ error: 'Error updating card' });
  }
});

// Reorder cards endpoint
app.post('/api/cards/reorder', (req, res) => {
  try {
    const { reorderedCards } = req.body;
    if (!Array.isArray(reorderedCards)) {
      return res.status(400).json({ error: 'reorderedCards must be an array' });
    }
    const db = readDb();
    reorderedCards.forEach((item: any) => {
      const card = db.cards.find(c => c.id === item.id);
      if (card) {
        card.columnId = item.columnId;
        card.position = item.position;
      }
    });
    writeDb(db);
    res.json({ message: 'Card positions successfully updated' });
  } catch (error: any) {
    res.status(500).json({ error: 'Error reordering cards' });
  }
});

app.delete('/api/cards/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = readDb();
    const cardToDelete = db.cards.find(c => c.id === id);
    if (cardToDelete) {
      const boardId = getBoardIdForColumn(db, cardToDelete.columnId);
      logNotification(`Card "${cardToDelete.title}" deleted`, 'delete', boardId);
    }
    db.cards = db.cards.filter(c => c.id !== id);
    db.subtasks = db.subtasks.filter(s => s.cardId !== id);
    writeDb(db);
    res.json({ message: 'Card successfully deleted' });
  } catch (error: any) {
    res.status(500).json({ error: 'Error deleting card' });
  }
});

// --- SUBTASK ENDPOINTS ---
app.get('/api/all-subtasks', (req, res) => {
  try {
    const db = readDb();
    res.json(db.subtasks || []);
  } catch (error: any) {
    res.status(500).json({ error: 'Error reading all subtasks' });
  }
});

app.get('/api/subtasks', (req, res) => {
  try {
    const { cardId, boardId } = req.query;
    const db = readDb();
    let result = db.subtasks || [];
    if (cardId) {
      result = result.filter(s => s.cardId === String(cardId));
    } else if (boardId) {
      const boardCols = (db.columns || []).filter(c => c.boardId === String(boardId)).map(c => c.id);
      const boardCardIds = (db.cards || []).filter(card => boardCols.includes(card.columnId)).map(card => card.id);
      result = result.filter(s => boardCardIds.includes(s.cardId));
    }
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: 'Error querying subtasks' });
  }
});

app.post('/api/subtasks/sync-batch', (req, res) => {
  try {
    const { subtasks: clientSubtasks } = req.body;
    if (!Array.isArray(clientSubtasks)) {
      return res.status(400).json({ error: 'subtasks must be an array' });
    }
    const db = readDb();
    db.subtasks = db.subtasks || [];
    let addedCount = 0;
    let updatedCount = 0;

    clientSubtasks.forEach((cSub: any) => {
      if (!cSub || !cSub.cardId || !cSub.title) return;
      const existing = db.subtasks.find(s => s.id === cSub.id);
      if (!existing) {
        db.subtasks.push({
          id: cSub.id || generateId('s'),
          cardId: cSub.cardId,
          title: cSub.title,
          isCompleted: !!cSub.isCompleted,
          createdAt: cSub.createdAt || new Date().toISOString()
        });
        addedCount++;
      } else {
        if (cSub.isCompleted !== undefined && existing.isCompleted !== cSub.isCompleted) {
          existing.isCompleted = cSub.isCompleted;
          updatedCount++;
        }
        if (cSub.title && existing.title !== cSub.title) {
          existing.title = cSub.title;
          updatedCount++;
        }
      }
    });

    if (addedCount > 0 || updatedCount > 0) {
      writeDb(db);
    }
    res.json({ success: true, total: db.subtasks.length, added: addedCount, updated: updatedCount, subtasks: db.subtasks });
  } catch (error: any) {
    res.status(500).json({ error: 'Error batch syncing subtasks' });
  }
});

app.get('/api/cards/:cardId/subtasks', (req, res) => {
  try {
    const { cardId } = req.params;
    const db = readDb();
    const filteredSubtasks = (db.subtasks || []).filter(s => s.cardId === cardId);
    res.json(filteredSubtasks);
  } catch (error: any) {
    res.status(500).json({ error: 'Error reading subtasks' });
  }
});

app.post('/api/subtasks', (req, res) => {
  try {
    const { cardId, title, isCompleted } = req.body;
    if (!cardId || !title) {
      return res.status(400).json({ error: 'cardId and title are required' });
    }
    const db = readDb();
    const newSubtask: Subtask = {
      id: generateId('s'),
      cardId,
      title,
      isCompleted: isCompleted || false,
      createdAt: new Date().toISOString()
    };
    db.subtasks.push(newSubtask);
    writeDb(db);
    const boardId = getBoardIdForCard(db, cardId);
    const card = db.cards.find(c => c.id === cardId);
    logNotification(`Added subtask "${newSubtask.title}" to card "${card?.title || ''}"`, 'create', boardId);
    res.status(201).json(newSubtask);
  } catch (error: any) {
    res.status(500).json({ error: 'Error creating subtask' });
  }
});

app.put('/api/subtasks/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { title, isCompleted } = req.body;
    const db = readDb();
    const subIndex = db.subtasks.findIndex(s => s.id === id);
    if (subIndex === -1) {
      return res.status(404).json({ error: 'Subtask not found' });
    }
    const subtaskBefore = db.subtasks[subIndex];
    if (title !== undefined) db.subtasks[subIndex].title = title;
    if (isCompleted !== undefined) db.subtasks[subIndex].isCompleted = isCompleted;
    writeDb(db);
    const boardId = getBoardIdForCard(db, subtaskBefore.cardId);
    const card = db.cards.find(c => c.id === subtaskBefore.cardId);
    if (isCompleted !== undefined && isCompleted !== subtaskBefore.isCompleted) {
      const statusText = isCompleted ? 'completed' : 'reopened';
      logNotification(`Subtask "${subtaskBefore.title}" on card "${card?.title || ''}" marked as ${statusText}`, 'update', boardId);
    } else {
      logNotification(`Subtask "${subtaskBefore.title}" on card "${card?.title || ''}" updated`, 'update', boardId);
    }
    res.json(db.subtasks[subIndex]);
  } catch (error: any) {
    res.status(500).json({ error: 'Error updating subtask' });
  }
});

app.delete('/api/subtasks/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = readDb();
    const subToDelete = db.subtasks.find(s => s.id === id);
    if (subToDelete) {
      const boardId = getBoardIdForCard(db, subToDelete.cardId);
      const card = db.cards.find(c => c.id === subToDelete.cardId);
      logNotification(`Deleted subtask "${subToDelete.title}" from card "${card?.title || ''}"`, 'delete', boardId);
    }
    db.subtasks = db.subtasks.filter(s => s.id !== id);
    writeDb(db);
    res.json({ message: 'Subtask successfully deleted' });
  } catch (error: any) {
    res.status(500).json({ error: 'Error deleting subtask' });
  }
});

// Force-run attribute migration endpoint
app.post('/api/cards/migrate-attributes', (req, res) => {
  try {
    const db = readDb(); // readDb triggers the automatic migration and writes to file if modified
    res.json({ message: 'Card attributes migration completed successfully', totalCards: db.cards.length });
  } catch (error: any) {
    res.status(500).json({ error: 'Error running card migration' });
  }
});

// --- COMMENT ENDPOINTS ---
app.get('/api/cards/:cardId/comments', (req, res) => {
  try {
    const { cardId } = req.params;
    const db = readDb();
    const filteredComments = db.comments.filter(c => c.cardId === cardId);
    res.json(filteredComments);
  } catch (error: any) {
    res.status(500).json({ error: 'Error reading comments' });
  }
});

app.post('/api/comments', (req, res) => {
  try {
    const { cardId, author, text } = req.body;
    if (!cardId || !author || !text) {
      return res.status(400).json({ error: 'cardId, author, and text are required' });
    }
    const db = readDb();
    const newComment = {
      id: generateId('c'),
      cardId,
      author,
      text,
      createdAt: new Date().toISOString()
    };
    db.comments.push(newComment);
    writeDb(db);
    const boardId = getBoardIdForCard(db, cardId);
    const card = db.cards.find(c => c.id === cardId);
    logNotification(`New comment by ${author} on card "${card?.title || ''}": "${text.length > 30 ? text.substring(0, 30) + '...' : text}"`, 'update', boardId);
    res.status(201).json(newComment);
  } catch (error: any) {
    res.status(500).json({ error: 'Error adding comment' });
  }
});

app.delete('/api/comments/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = readDb();
    db.comments = db.comments.filter(c => c.id !== id);
    writeDb(db);
    res.json({ message: 'Comment successfully deleted' });
  } catch (error: any) {
    res.status(500).json({ error: 'Error deleting comment' });
  }
});

// --- NOTIFICATION ENDPOINTS ---
app.get('/api/notifications', (req, res) => {
  try {
    const { boardId } = req.query;
    const db = readDb();
    let notifs = db.notifications || [];
    if (boardId) {
      notifs = notifs.filter(n => n.boardId === boardId);
    }
    notifs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(notifs);
  } catch (error) {
    res.status(500).json({ error: 'Error reading notifications' });
  }
});

app.post('/api/notifications/clear', (req, res) => {
  try {
    const { boardId } = req.body;
    const db = readDb();
    if (boardId) {
      db.notifications = (db.notifications || []).filter(n => n.boardId !== boardId);
    } else {
      db.notifications = [];
    }
    writeDb(db);
    res.json({ message: 'Notifications cleared' });
  } catch (error) {
    res.status(500).json({ error: 'Error clearing notifications' });
  }
});

// --- BULK IMPORT ENDPOINT ---
app.post('/api/cards/import', async (req, res) => {
  try {
    const { columnId, text, useAi } = req.body;
    if (!columnId || !text) {
      return res.status(400).json({ error: 'columnId and text are required' });
    }

    const db = readDb();
    db.cards = db.cards || [];
    db.subtasks = db.subtasks || [];
    db.notifications = db.notifications || [];

    const col = db.columns.find(c => c.id === columnId);
    const boardId = col?.boardId;
    const colCards = db.cards.filter(c => c.columnId === columnId);
    let startPos = colCards.length;
    const importedCards: Card[] = [];

    // 1. Detect if the text is structured JSON (Requirements matrix, task list, or card array)
    let isStructuredJson = false;
    let jsonItems: any[] = [];
    let jsonMetadata: any = null;

    try {
      const trimmed = text.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          isStructuredJson = true;
          jsonItems = parsed;
        } else if (parsed && typeof parsed === 'object') {
          jsonMetadata = parsed.metadata || null;
          const candidates = parsed.requirements || parsed.tasks || parsed.cards || parsed.items || parsed.issues || parsed.stories;
          if (Array.isArray(candidates)) {
            isStructuredJson = true;
            jsonItems = candidates;
          } else if (parsed.title || parsed.requirement || parsed.name) {
            isStructuredJson = true;
            jsonItems = [parsed];
          }
        }
      }
    } catch {
      isStructuredJson = false;
    }

    // CASE A: Direct high-fidelity JSON parsing (Instantaneous, 100% accurate, zero latency/timeout)
    if (isStructuredJson && jsonItems.length > 0) {
      for (const item of jsonItems) {
        const cardId = generateId('card');
        const reqId = item.requirementId || item.id || item.taskId || item.key || item.code || null;
        const rawTitle = item.requirement || item.title || item.name || item.summary || item.description || (reqId ? `Requirement ${reqId}` : 'Untitled Task');
        const title = typeof rawTitle === 'string' ? rawTitle.trim() : String(rawTitle);

        // Map Priority
        let priority: 'P0' | 'P1' | 'P2' | 'P3' | string = 'P1';
        const rawPrio = (item.priority || '').toString().toLowerCase();
        if (rawPrio.includes('must') || rawPrio.includes('p0') || rawPrio.includes('crit') || rawPrio.includes('highest')) {
          priority = 'P0';
        } else if (rawPrio.includes('should') || rawPrio.includes('p1') || rawPrio.includes('high')) {
          priority = 'P1';
        } else if (rawPrio.includes('could') || rawPrio.includes('p2') || rawPrio.includes('med')) {
          priority = 'P2';
        } else if (rawPrio.includes("won't") || rawPrio.includes('wont') || rawPrio.includes('p3') || rawPrio.includes('low')) {
          priority = 'P3';
        }

        // Map Story Points & Difficulty
        let storyPoints = 3;
        if (typeof item.storyPoints === 'number') {
          storyPoints = item.storyPoints;
        } else if (priority === 'P0') {
          storyPoints = 5;
        } else if (priority === 'P1') {
          storyPoints = 3;
        } else if (priority === 'P2') {
          storyPoints = 2;
        } else if (priority === 'P3') {
          storyPoints = 1;
        }

        let difficulty: 'Easy' | 'Medium' | 'Hard' = 'Medium';
        if (item.difficulty === 'Easy' || item.difficulty === 'Medium' || item.difficulty === 'Hard') {
          difficulty = item.difficulty;
        } else if (priority === 'P0') {
          difficulty = 'Hard';
        } else if (priority === 'P2' || priority === 'P3') {
          difficulty = 'Easy';
        }

        // Tags
        const tagsSet = new Set<string>();
        if (item.category) tagsSet.add(item.category);
        if (item.processStep) tagsSet.add(item.processStep);
        if (item.priority) tagsSet.add(item.priority);
        if (Array.isArray(item.tags)) {
          item.tags.forEach((t: any) => typeof t === 'string' && tagsSet.add(t.trim()));
        }
        if (jsonMetadata?.workstream) tagsSet.add(jsonMetadata.workstream);
        const tags = Array.from(tagsSet).filter(Boolean);

        // DoD & Acceptance Criterion
        let dod: string | null = null;
        const ac = item.acceptanceCriterion;
        if (item.dod) {
          dod = item.dod;
        } else if (ac) {
          if (typeof ac === 'string') {
            dod = ac;
          } else if (typeof ac === 'object') {
            dod = `[${ac.id || 'AC'}] ${ac.description || ''}${ac.validationMethod ? ' | Validation: ' + ac.validationMethod : ''}${ac.evidenceDeliverable ? ' | Deliverable: ' + ac.evidenceDeliverable : ''}`;
          }
        }

        // Dependencies
        let dependencyNote: string | null = null;
        if (item.dependencyNote) {
          dependencyNote = item.dependencyNote;
        } else if (item.dependency) {
          if (typeof item.dependency === 'string') {
            dependencyNote = item.dependency;
          } else if (typeof item.dependency === 'object') {
            const dep = item.dependency;
            dependencyNote = `${dep.description || ''}${dep.owner && dep.owner !== 'TBD' ? ' [Owner: ' + dep.owner + ']' : ''}${dep.resolutionPoint ? ' (Resolution: ' + dep.resolutionPoint + ')' : ''}`;
          }
        }

        // Rich Markdown Description
        let description = '';
        if (item.description && typeof item.description === 'string' && item.description !== title) {
          description += `${item.description}\n\n`;
        }

        description += `### 📋 Scope & Definition\n${title}\n\n`;

        if (item.category || item.processStep) {
          description += `**Category:** ${item.category || 'General'} | **Process Step:** ${item.processStep || 'N/A'}\n\n`;
        }

        if (item.status && typeof item.status === 'object') {
          description += `**Status:** Requirement: \`${item.status.requirement || 'Draft'}\` • Acceptance: \`${item.status.acceptance || 'Not Tested'}\` • Approval: \`${item.status.approval || 'Not Submitted'}\`\n\n`;
        }

        if (ac && typeof ac === 'object') {
          description += `#### 🎯 Acceptance Criterion (${ac.id || 'AC'})\n`;
          if (ac.description) description += `- **Criteria:** ${ac.description}\n`;
          if (ac.validationMethod) description += `- **Validation Method:** ${ac.validationMethod}\n`;
          if (ac.evidenceDeliverable) description += `- **Evidence Deliverable:** ${ac.evidenceDeliverable}\n`;
          description += `\n`;
        }

        if (item.raci && typeof item.raci === 'object') {
          const raci = item.raci;
          description += `#### 👥 RACI Ownership\n`;
          description += `- **A (Accountable):** ${raci.accountable || 'Unassigned'}\n`;
          description += `- **R (Responsible):** ${raci.responsible || 'Unassigned'}\n`;
          if (Array.isArray(raci.consulted) && raci.consulted.length > 0) {
            description += `- **C (Consulted):** ${raci.consulted.join(', ')}\n`;
          }
          if (Array.isArray(raci.informed) && raci.informed.length > 0) {
            description += `- **I (Informed):** ${raci.informed.join(', ')}\n`;
          }
          description += `\n`;
        }

        if (item.risk && typeof item.risk === 'object' && item.risk.description) {
          description += `#### ⚠️ Risk & Mitigation\n`;
          description += `- **Risk:** ${item.risk.description} (Rating: ${item.risk.rating || 'TBD'})\n`;
          if (item.risk.response) description += `- **Response:** ${item.risk.response}\n`;
          description += `\n`;
        }

        if (item.dependency && typeof item.dependency === 'object' && item.dependency.description) {
          description += `#### 🔗 Dependencies\n`;
          description += `- **Dependency:** ${item.dependency.description}\n`;
          if (item.dependency.resolutionPoint) description += `- **Resolution Point:** ${item.dependency.resolutionPoint}\n`;
          if (item.dependency.owner && item.dependency.owner !== 'TBD') description += `- **Owner:** ${item.dependency.owner}\n`;
        }

        const newCard: Card = {
          id: cardId,
          columnId,
          taskId: reqId,
          title,
          description: description.trim(),
          storyPoints,
          difficulty,
          tags,
          priority,
          dueDate: null,
          position: startPos++,
          createdAt: new Date().toISOString(),
          stream: item.category || item.workstream || jsonMetadata?.workstream || null,
          initiative: item.objectives?.initiative || item.initiative || jsonMetadata?.project || null,
          epic: item.objectives?.workstream || item.epic || null,
          dod,
          dependencyNote
        };

        db.cards.push(newCard);
        importedCards.push(newCard);

        // Generate corresponding subtasks for tracking
        if (Array.isArray(item.subtasks) && item.subtasks.length > 0) {
          item.subtasks.forEach((st: any) => {
            db.subtasks.push({
              id: generateId('s'),
              cardId,
              title: typeof st === 'string' ? st : st.title || 'Subtask',
              isCompleted: typeof st === 'object' ? !!st.completed : false,
              createdAt: new Date().toISOString()
            });
          });
        } else if (ac && typeof ac === 'object') {
          db.subtasks.push(
            {
              id: generateId('s'),
              cardId,
              title: `Document and baseline requirement ${reqId || ''}`,
              isCompleted: false,
              createdAt: new Date().toISOString()
            },
            {
              id: generateId('s'),
              cardId,
              title: ac.validationMethod ? `Verify: ${ac.validationMethod}` : 'Validate acceptance criteria',
              isCompleted: false,
              createdAt: new Date().toISOString()
            },
            {
              id: generateId('s'),
              cardId,
              title: ac.evidenceDeliverable ? `Produce evidence: ${ac.evidenceDeliverable}` : 'Assemble deliverable artifacts',
              isCompleted: false,
              createdAt: new Date().toISOString()
            }
          );
        }
      }
    } else {
      // CASE B: Plain Text / Notes (Either with AI Mode or deterministic line parser)
      let aiExtractedTasks: any[] | null = null;
      const aiClient = getGenAiClient();

      if (useAi && aiClient) {
        try {
          const systemInstruction = `You are an expert Project Coordinator.
You will receive raw text containing plans, notes, or lists of tasks.
Your job is to extract clear, individual tasks (cards) from that text in English.
For each task determine:
1. Clear and concise title in English.
2. Short description with details if mentioned in the text (otherwise "").
3. Story Points (1, 2, 3, 5, 8 or null).
4. Difficulty ('Easy', 'Medium', 'Hard' or null).
5. List of relevant tags (array of strings).
Return exclusively a valid JSON object matching the defined schema.`;

          const response = await aiClient.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: text.slice(0, 15000),
            config: {
              systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  tasks: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        description: { type: Type.STRING },
                        storyPoints: { type: Type.INTEGER },
                        difficulty: { type: Type.STRING },
                        tags: { type: Type.ARRAY, items: { type: Type.STRING } }
                      },
                      required: ['title', 'description']
                    }
                  }
                },
                required: ['tasks']
              }
            }
          });

          if (response.text) {
            const parsedResult = JSON.parse(response.text);
            if (Array.isArray(parsedResult.tasks) && parsedResult.tasks.length > 0) {
              aiExtractedTasks = parsedResult.tasks;
            }
          }
        } catch (aiErr) {
          console.warn('[SmartPM Bulk Import] Gemini processing failed or quota hit, falling back to line parser:', aiErr);
        }
      }

      if (aiExtractedTasks && aiExtractedTasks.length > 0) {
        aiExtractedTasks.forEach((task: any) => {
          const newCard: Card = {
            id: generateId('card'),
            columnId,
            title: task.title,
            description: task.description || '',
            storyPoints: task.storyPoints !== undefined ? task.storyPoints : null,
            difficulty: task.difficulty || null,
            tags: task.tags || [],
            dueDate: null,
            position: startPos++,
            createdAt: new Date().toISOString()
          };
          db.cards.push(newCard);
          importedCards.push(newCard);
        });
      } else {
        // Deterministic line-by-line parser
        const lines = text.split('\n').map((l: string) => l.trim()).filter((l: string) => l.length > 0);
        lines.forEach((line: string) => {
          const cleanTitle = line.replace(/^[\s\-\*\d\.\)]+/, '').trim();
          if (cleanTitle && cleanTitle.length > 1) {
            const newCard: Card = {
              id: generateId('card'),
              columnId,
              title: cleanTitle,
              description: '',
              storyPoints: null,
              difficulty: null,
              tags: [],
              dueDate: null,
              position: startPos++,
              createdAt: new Date().toISOString()
            };
            db.cards.push(newCard);
            importedCards.push(newCard);
          }
        });
      }
    }

    writeDb(db);
    const colName = col ? col.name : 'Target Column';
    logNotification(`Imported ${importedCards.length} tasks into column "${colName}"`, 'create', boardId);
    res.status(201).json(importedCards);
  } catch (error: any) {
    console.error('Import Error:', error);
    res.status(500).json({ error: 'Error importing tasks: ' + error.message });
  }
});


// ============================================================================
// API ROUTES FOR SMART PM ASSISTANT (GEMINI API)
// ============================================================================

// AI Status check endpoint
app.get('/api/ai/status', (req, res) => {
  const hasKey = !!process.env.GEMINI_API_KEY;
  res.json({
    available: hasKey,
    model: 'gemini-4-hydrogen',
    mode: hasKey ? 'live_gemini_ai' : 'fallback_engine'
  });
});

// 1. Card Breakdown: Task decomposition into subtasks, Story Points, and difficulty
app.post('/api/ai/breakdown', async (req, res) => {
  const { title, description } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'Task title is required for AI breakdown.' });
  }

  const aiClient = getGenAiClient();
  if (aiClient) {
    try {
      const systemInstruction = `You are an expert technical lead and Agile Project Manager (SmartPM).
Your job is to receive a task title and description, and decompose it into clear, logical, technically precise subtasks (checklist items) written in professional English or Serbian matching the prompt language.
Also estimate task complexity in Story Points (allowed values: 1, 2, 3, 5, 8) and assign difficulty ('Easy', 'Medium', or 'Hard').
Suggest 2-3 relevant tags (e.g. 'Frontend', 'Auth', 'Database', 'API', 'Design', 'Startup').
Respond strictly in valid JSON format following the schema.`;

      const prompt = `Task Title: "${title}"
Task Description: "${description || 'No description.'}"`;

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              story_points: {
                type: Type.INTEGER,
                description: 'Story Points estimate (1, 2, 3, 5, 8)'
              },
              difficulty: {
                type: Type.STRING,
                description: "Difficulty level: 'Easy', 'Medium', or 'Hard'"
              },
              subtasks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING, description: 'Clear subtask title' },
                    completed: { type: Type.BOOLEAN, description: 'Always initialize to false' }
                  },
                  required: ['title', 'completed']
                },
                description: 'Array of technical subtasks'
              },
              tags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Suggested tags'
              }
            },
            required: ['story_points', 'difficulty', 'subtasks', 'tags']
          }
        }
      });

      const resultText = response.text;
      if (resultText) {
        const aiResponse = JSON.parse(resultText);
        return res.json({ ...aiResponse, isFallback: false });
      }
    } catch (err) {
      console.warn('[SmartPM AI Breakdown] GenAI failed, falling back gracefully:', err);
    }
  }

  // Smart Fallback Engine (Always succeeds even without quota/API key)
  const isGov = title.includes('GOV') || title.toLowerCase().includes('governance') || title.toLowerCase().includes('legal') || title.toLowerCase().includes('compliance') || title.toLowerCase().includes('registracija') || title.toLowerCase().includes('ugovor');
  const isProd = title.includes('PROD') || title.toLowerCase().includes('service') || title.toLowerCase().includes('code') || title.toLowerCase().includes('database') || title.toLowerCase().includes('api') || title.toLowerCase().includes('servis') || title.toLowerCase().includes('baza');
  const isInv = title.includes('INV') || title.toLowerCase().includes('fund') || title.toLowerCase().includes('investor') || title.toLowerCase().includes('pitch') || title.toLowerCase().includes('fond');

  let defaultSubtasks = [
    { title: `Define requirements and scope for "${title}"`, completed: false },
    { title: `Execute implementation and coordinate with team`, completed: false },
    { title: `Test and verify Definition of Done`, completed: false },
    { title: `Document results and update board status`, completed: false }
  ];

  if (isGov) {
    defaultSubtasks = [
      { title: `Prepare legal and governance documentation`, completed: false },
      { title: `Align with compliance requirements and legal counsel`, completed: false },
      { title: `Submit application / execute agreement`, completed: false },
      { title: `Archive signed records and update governance registry`, completed: false }
    ];
  } else if (isProd) {
    defaultSubtasks = [
      { title: `Write unit and integration tests for module`, completed: false },
      { title: `Implement required component/connector`, completed: false },
      { title: `Perform code review and security audit`, completed: false },
      { title: `Deploy to staging environment and verify`, completed: false }
    ];
  } else if (isInv) {
    defaultSubtasks = [
      { title: `Prepare pitch deck and financial models`, completed: false },
      { title: `Internal review with team and metric validation`, completed: false },
      { title: `Investor outreach and meeting scheduling`, completed: false },
      { title: `Record investor feedback and define next action steps`, completed: false }
    ];
  }

  return res.json({
    isFallback: true,
    story_points: title.includes('P0') ? 5 : title.includes('P1') ? 3 : 2,
    difficulty: title.includes('P0') ? 'Hard' : 'Medium',
    subtasks: defaultSubtasks,
    tags: [isGov ? 'Governance' : isProd ? 'Engineering' : isInv ? 'Investor' : 'Task', 'SmartPM']
  });
});

// 2. Board Summary: Analysis of full board progress, bottlenecks, and advice
app.post('/api/ai/summary', async (req, res) => {
  const { boardName, columns = [], cards = [], subtasks = [] } = req.body;

  const totalCards = cards.length;
  const lastColId = columns[columns.length - 1]?.id;
  const firstColId = columns[0]?.id;
  const doneCards = cards.filter((c: any) => c.columnId === lastColId);
  const inProgressCards = cards.filter((c: any) => c.columnId !== lastColId && c.columnId !== firstColId);
  const totalSp = cards.reduce((acc: number, c: any) => acc + (c.storyPoints || 0), 0);
  const doneSp = doneCards.reduce((acc: number, c: any) => acc + (c.storyPoints || 0), 0);
  const progressPct = totalSp > 0 ? Math.round((doneSp / totalSp) * 100) : 0;

  const fallbackSummary = {
    isFallback: true,
    notice: '⚠️ Response provided without AI service: Gemini AI is currently unavailable. Report calculated via SmartPM Analytical Engine.',
    status: `Sprint progress is at ${progressPct}% completion (${doneCards.length}/${totalCards} cards completed). Velocity: ${doneSp}/${totalSp} Story Points.`,
    bottlenecks: inProgressCards.length > 3
      ? [`High Work-In-Progress (WIP): ${inProgressCards.length} tasks currently active across in-progress columns.`, `Ensure team capacity is not overloaded before pulling new cards.`]
      : ['Verify that all backlog items have assigned RACI roles and Gherkin acceptance criteria.'],
    nextSteps: [
      'Focus team efforts on testing and merging current in-progress items.',
      'Use SpecDev Hub to link technical specifications with active sprint cards.',
      'Test automated CI/CD state transitions using the Webhook Hub Simulator.'
    ],
    summaryText: `SmartPM Board Progress Analysis (Fallback Engine):\n\nThe board "${boardName || 'Kanban Board'}" currently tracks ${totalCards} cards across ${columns.length} columns with a total complexity of ${totalSp} Story Points. Overall completion stands at ${progressPct}% (${doneCards.length} tasks finished, ${doneSp} SP delivered).\n\nKey Recommendation: Maintain focus on completing in-flight work items to prevent task fragmentation and ensure consistent delivery throughput.`
  };

  const aiClient = getGenAiClient();
  if (aiClient) {
    try {
      const systemInstruction = `You are a top Agile Project Manager and Scrum Master.
You will receive the current state of a Kanban board in JSON format.
Your job is to analyze project status and generate a smart, highly professional progress report in clear English.
The report must include:
1. Concise status summary (status).
2. Identified bottlenecks (bottlenecks).
3. Concrete recommended next steps (nextSteps).
4. Detailed, encouraging, and actionable narrative summary text (summaryText).
Respond strictly in valid JSON format matching the schema.`;

      const boardStatePrompt = {
        boardName: boardName || 'Kanban Board',
        columns: columns.map((col: any) => ({ id: col.id, name: col.name })),
        cards: cards.map((c: any) => ({
          id: c.id,
          columnId: c.columnId,
          title: c.title,
          description: c.description,
          storyPoints: c.storyPoints,
          difficulty: c.difficulty,
          tags: c.tags,
          dueDate: c.dueDate,
          subtasksCount: subtasks.filter((s: any) => s.cardId === c.id).length,
          completedSubtasksCount: subtasks.filter((s: any) => s.cardId === c.id && s.isCompleted).length
        }))
      };

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: JSON.stringify(boardStatePrompt, null, 2),
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              status: { type: Type.STRING, description: 'Project status summary' },
              bottlenecks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Identified process bottlenecks'
              },
              nextSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Recommended next steps'
              },
              summaryText: { type: Type.STRING, description: 'Detailed team lead narrative report' }
            },
            required: ['status', 'bottlenecks', 'nextSteps', 'summaryText']
          }
        }
      });

      const resultText = response.text;
      if (resultText) {
        const aiResponse = JSON.parse(resultText);
        return res.json({ ...aiResponse, isFallback: false });
      }
    } catch (error: any) {
      console.log('[SmartPM Engine] Operating via fallback generator for board summary:', error);
    }
  }

  return res.json(fallbackSummary);
});

// 3. Smart Tagging & Validation: Description clarity check and category suggestions
app.post('/api/ai/validate', async (req, res) => {
  const { title, description } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'Task title is required for validation.' });
  }

  const aiClient = getGenAiClient();
  if (aiClient) {
    try {
      const systemInstruction = `You are a thorough QA engineer and project admin.
Your job is to analyze task title and description and evaluate whether it is clear and detailed enough for a developer to start work (isValid = true if clear and complete, false if vague or too short).
Return constructive feedback in English on how to improve the description, and suggest relevant tags.
Respond strictly in valid JSON format matching the schema.`;

      const prompt = `Task Title: "${title}"
Task Description: "${description || ''}"`;

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isValid: { type: Type.BOOLEAN, description: 'Whether the task description is clear and actionable' },
              feedback: { type: Type.STRING, description: 'Advice for improvement or praise' },
              suggestedTags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Suggested tags based on analysis'
              }
            },
            required: ['isValid', 'feedback', 'suggestedTags']
          }
        }
      });

      const resultText = response.text;
      if (resultText) {
        const aiResponse = JSON.parse(resultText);
        return res.json({ ...aiResponse, isFallback: false });
      }
    } catch (error: any) {
      console.log('[SmartPM Engine] Operating via fallback generator for validation:', error);
    }
  }

  const isDetailed = (description || '').length > 15;
  return res.json({
    isFallback: true,
    isValid: isDetailed,
    feedback: isDetailed
      ? 'Task description and acceptance criteria are clear for engineering implementation.'
      : 'It is recommended to add specific acceptance criteria or technical implementation steps.',
    suggestedTags: ['Feature', 'Development', 'SmartPM']
  });
});

// 4. SmartPM Copilot: Popup AI assistant for app usage and PM methodologies
app.post('/api/ai/copilot', async (req, res) => {
  const { messages, context } = req.body;
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Messages array is required.' });
  }

  const aiClient = getGenAiClient();
  if (aiClient) {
    try {
      const systemInstruction = `You are SmartPM Copilot — an expert AI assistant and advisor for project management, agile roadmaps, RACI matrix allocation, software specifications, and the SmartPM application.
Always respond strictly in English regardless of the user's input language.

Your capabilities in SmartPM:
1. 🚀 Project Management & Startup Guide: Assist with tasks, roadmaps, milestones, sprints, backlog decomposition, RACI matrices, and SpecDev Center.
2. 💡 Practical PM Advice: Offer actionable, clear advice for tech leads, founders, and scrum masters.
3. 🔍 Contextual Insights: Leverage the provided active board, columns, cards, and team structure.
4. ⚙️ App features: Explain how to move cards across boards, configure RACI, use SpecDev with Gherkin BDD, import CSV/JSON, and run PMO AI use cases.

RESPONSE STYLE:
- Always in English.
- Clear, helpful, professional, and friendly.
- Use clean Markdown with bolding, numbered lists, and bullet points.`;

      let formattedPrompt = '';
      if (context) {
        formattedPrompt += `[CURRENT USER PROJECT & BOARD CONTEXT]:\n`;
        if (context.projectName) formattedPrompt += `- Project: ${context.projectName}\n`;
        if (context.boardName) formattedPrompt += `- Active Board: ${context.boardName}\n`;
        if (context.columnsCount !== undefined) formattedPrompt += `- Columns Count: ${context.columnsCount}\n`;
        if (context.cardsCount !== undefined) formattedPrompt += `- Total Cards: ${context.cardsCount}\n`;
        if (context.membersCount !== undefined) formattedPrompt += `- Team Members: ${context.membersCount}\n`;
        if (context.columnNames) formattedPrompt += `- Columns on Board: ${context.columnNames.join(', ')}\n`;
        formattedPrompt += `\n`;
      }

      formattedPrompt += `[CONVERSATION HISTORY]:\n`;
      messages.forEach((msg: any) => {
        const sender = msg.role === 'user' ? 'User' : 'SmartPM Copilot';
        formattedPrompt += `${sender}: ${msg.content}\n\n`;
      });

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: formattedPrompt,
        config: {
          systemInstruction,
        }
      });

      const responseText = response.text;
      if (responseText) {
        return res.json({
          responseText,
          isFallback: false,
          model: 'gemini-4-hydrogen'
        });
      }
    } catch (err: any) {
      console.warn('[SmartPM Copilot] GenAI call failed, falling back:', err?.message || err);
    }
  }

  // Smart Context-Aware Fallback Engine
  const lastUserMsg = messages[messages.length - 1]?.content || '';
  const query = lastUserMsg.toLowerCase();
  
  let fallbackText = '';
  if (query.includes('kredit') || query.includes('credit') || query.includes('ai assist') || query.includes('gemini') || query.includes('model') || query.includes('dostupan') || query.includes('isti odgovor') || query.includes('same response') || query.includes('available')) {
    fallbackText = `### 🤖 SmartPM Copilot & Gemini AI Status

SmartPM Copilot is powered by **Google Gemini 3.7 Flash** with seamless resilience handling:

1. **⚡ Live Gemini 3.7 Flash**: When an API key is connected, requests are processed by Google's latest Gemini model in real time.
2. **🛡️ Zero-Downtime Deterministic Fallback Engine**: If rate limits, network interruptions, or quota boundaries occur, SmartPM seamlessly routes requests through its internal analytics engine so your workflows are never interrupted.

**Available AI Capabilities in SmartPM:**
- 🎯 **AI Auto-Breakdown**: Decompose tasks into subtasks with estimated Story Points in the Card modal.
- 📊 **AI Board Summary**: Analyze sprint progress, bottlenecks, and delivery velocity.
- 📐 **SpecDev Center**: Generate detailed software specifications and Gherkin BDD test scenarios.
- 📋 **PMO AI Studio (PM_AI_UC)**: 5 automated tools for meeting minutes, WBS planning, SOR requirements, and executive status reporting.

Feel free to ask any question regarding PM methodologies (Scrum, Kanban, RACI, EVM) or application features!`;
  } else if (query.includes('specdev') || query.includes('spec') || query.includes('gherkin')) {
    fallbackText = `### 📐 SpecDev Center (Specification-Driven Development)
The SpecDev module bridges technical specifications and Gherkin acceptance criteria directly to Kanban cards:
- **Specifications & Architecture**: Define project scope, REST API endpoints, and versioning (v1.0.0, v1.1.0).
- **Gherkin Acceptance Scenarios**: BDD Given-When-Then test cases.
- **Linked Sprint Cards**: Seamlessly convert approved specifications into actionable Kanban cards on the board.`;
  } else if (query.includes('raci')) {
    fallbackText = `### 👥 RACI Matrix in SmartPM
The RACI framework clearly defines team roles and accountabilities:
- **R (Responsible)**: The team member who performs the work (e.g. writing code or technical artifacts).
- **A (Accountable)**: The single owner with sign-off authority. Exactly one 'A' per task.
- **C (Consulted)**: Subject matter experts providing input (multi-select supported).
- **I (Informed)**: Stakeholders and team members kept updated on progress.`;
  } else if (query.includes('move') || query.includes('prebaci') || query.includes('transfer') || query.includes('tabla') || query.includes('board')) {
    fallbackText = `### 🔄 How to Transfer a Card to Another Board
1. Click on any card to open its detail modal.
2. In the modal header, click the **Move to Board / Transfer** button.
3. Select your target project board and destination column.
4. The card will immediately relocate with an automated audit log entry.`;
  } else {
    fallbackText = `### 🎯 SmartPM Assistant
I am ready to help you with your project and Agile workflows:
- **Active Context**: Working on board *${context?.boardName || 'Current Board'}* with ${context?.cardsCount || 0} tasks.
- **AI Task Breakdown**: Open any card and click *AI Auto-Breakdown* to generate subtasks and estimate story points.
- **Sprint & Board Overview**: Review completion percentages and velocity metrics in the board header.
- **PMO Toolkit**: Utilize automated meeting minutes conversion, WBS project plan generation, and executive status reports.`;
  }

  return res.json({
    responseText: fallbackText,
    isFallback: true,
    model: 'SmartPM Fallback Engine'
  });
});

// ============================================================================
// SPECDEV (SPECIFICATION-DRIVEN DEVELOPMENT) ENDPOINTS
// ============================================================================

app.get('/api/specs', (req, res) => {
  const db = readDb();
  let specs = db.specs || [];
  const { projectId, boardId } = req.query;

  if (projectId) {
    specs = specs.filter(s => s.projectId === projectId);
  }
  if (boardId) {
    specs = specs.filter(s => !s.boardId || s.boardId === boardId);
  }

  res.json(specs);
});

app.get('/api/specs/:id', (req, res) => {
  const db = readDb();
  const spec = (db.specs || []).find(s => s.id === req.params.id);
  if (!spec) {
    return res.status(404).json({ error: 'Specification not found.' });
  }
  res.json(spec);
});

app.post('/api/specs', (req, res) => {
  const db = readDb();
  if (!db.specs) db.specs = [];

  const { projectId, boardId, title, code, category, status, overview, technicalDetails, author } = req.body;

  if (!title || !projectId) {
    return res.status(400).json({ error: 'Project and spec title are required.' });
  }

  const newSpec: any = {
    id: `spec_${Date.now()}`,
    projectId,
    boardId: boardId || null,
    title,
    code: code || `SPEC-${Math.floor(10 + Math.random() * 90)}`,
    category: category || 'Functional',
    status: status || 'Draft',
    currentVersion: 'v1.0.0',
    versions: [
      {
        version: 'v1.0.0',
        updatedAt: new Date().toISOString(),
        author: author || 'Slaviša G.',
        changelog: 'Initial specification creation.',
        overviewSummary: overview ? overview.slice(0, 100) + '...' : ''
      }
    ],
    overview: overview || '',
    technicalDetails: technicalDetails || '',
    scenarios: [],
    linkedCardIds: [],
    author: author || 'Slaviša G.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.specs.unshift(newSpec);
  writeDb(db);
  res.status(201).json(newSpec);
});

app.put('/api/specs/:id', (req, res) => {
  const db = readDb();
  if (!db.specs) db.specs = [];
  const index = db.specs.findIndex(s => s.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Specification not found.' });
  }

  const existingSpec = db.specs[index];
  const updates = req.body;

  let versions = existingSpec.versions || [];

  if (updates.bumpVersion && updates.changelog) {
    const newVersionObj = {
      version: updates.newVersion || `v1.${versions.length}.0`,
      updatedAt: new Date().toISOString(),
      author: updates.author || existingSpec.author,
      changelog: updates.changelog,
      overviewSummary: (updates.overview || existingSpec.overview).slice(0, 100) + '...'
    };
    versions = [newVersionObj, ...versions];
    updates.currentVersion = newVersionObj.version;
  }

  const updatedSpec = {
    ...existingSpec,
    ...updates,
    versions,
    updatedAt: new Date().toISOString()
  };

  delete updatedSpec.bumpVersion;
  delete updatedSpec.changelog;
  delete updatedSpec.newVersion;

  db.specs[index] = updatedSpec;
  writeDb(db);
  res.json(updatedSpec);
});

app.delete('/api/specs/:id', (req, res) => {
  const db = readDb();
  if (!db.specs) db.specs = [];
  const initialLength = db.specs.length;
  db.specs = db.specs.filter(s => s.id !== req.params.id);

  if (db.specs.length === initialLength) {
    return res.status(404).json({ error: 'Specification not found.' });
  }

  writeDb(db);
  res.json({ success: true, message: 'Specification successfully deleted.' });
});

// AI Spec Generation endpoint
app.post('/api/ai/spec-generate', async (req, res) => {
  const { prompt, projectName, category } = req.body;
  if (!prompt) {
    return res.status(400).json({ error: 'Specification description or prompt is required.' });
  }

  const specCode = `SPEC-${Math.floor(10 + Math.random() * 90)}`;
  const fallbackSpec = {
    isFallback: true,
    notice: '⚠️ Specification generated via SmartPM SpecDev template engine (AI service currently unavailable).',
    title: prompt.slice(0, 45) + (prompt.length > 45 ? '...' : ''),
    code: specCode,
    category: category || 'Functional',
    overview: `[FALLBACK MODE] Specification defined according to SmartPM SpecDev template for: ${prompt}. Ensures alignment between business goals, Gherkin acceptance criteria, and active Kanban sprint cards.`,
    technicalDetails: `REST API Endpoints: /api/v1/spec-feature\nDatabase Schema: Standard PostgreSQL / JSON storage with audit trail.\nArchitecture: Component-based client with server-authoritative state management and real-time event webhooks.`,
    scenarios: [
      {
        title: `Verify core workflow for ${prompt.slice(0, 25)}`,
        feature: category || 'Functional',
        given: `Given the user is authenticated in SmartPM and viewing the active board`,
        when: `When the user initiates "${prompt.slice(0, 30)}"`,
        then: `Then the system validates input, updates state in real-time, and logs audit metrics`
      },
      {
        title: `Exception handling and validation check`,
        feature: category || 'Functional',
        given: `Given invalid parameters or missing permissions`,
        when: `When the request is submitted to the backend API`,
        then: `Then the system returns a descriptive error and prevents data corruption`
      }
    ]
  };

  const aiClient = getGenAiClient();
  if (aiClient) {
    try {
      const systemInstruction = `You are a Lead Software Architect and SpecDev Specialist.
Your task is to generate a detailed, production-ready specification and Gherkin acceptance test scenarios based on the user prompt.
Return exclusively a valid JSON object in the following format:

{
  "title": "Short clear specification title",
  "code": "SPEC-XX (e.g., SPEC-AUTH, SPEC-CART)",
  "category": "Functional" | "Technical" | "Architecture" | "API" | "Security",
  "overview": "Detailed description of scope, objectives, and value.",
  "technicalDetails": "Architecture, REST API routes, database structure, and exception handling.",
  "scenarios": [
    {
      "title": "Scenario title",
      "feature": "Feature area",
      "given": "Preconditions and starting state (Given)",
      "when": "Action taken (When)",
      "then": "Expected outcome (Then)"
    }
  ]
}`;

      const contents = `Generate full specification for project "${projectName || 'System'}" based on description:\n"${prompt}"\nCategory: ${category || 'Functional'}`;

      const response = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
        }
      });

      const resultText = response.text;
      if (resultText) {
        const generatedSpec = JSON.parse(resultText);
        return res.json(generatedSpec);
      }
    } catch (error: any) {
      console.log('[SmartPM Engine] Operating via fallback generator for spec generate');
    }
  }

  return res.json(fallbackSpec);
});

// AI Spec to Cards endpoint
app.post('/api/ai/spec-to-cards', async (req, res) => {
  const { specId, boardId } = req.body;
  const db = readDb();
  const spec = (db.specs || []).find(s => s.id === specId);

  if (!spec) {
    return res.status(404).json({ error: 'Specification not found.' });
  }

  const targetColumns = db.columns.filter(c => c.boardId === boardId);
  if (targetColumns.length === 0) {
    return res.status(400).json({ error: 'Target board has no columns.' });
  }

  const firstColId = targetColumns[0].id;

  const buildFallbackCards = () => {
    const cardsList: any[] = [];
    if (Array.isArray(spec.scenarios) && spec.scenarios.length > 0) {
      spec.scenarios.forEach((sc: any, idx: number) => {
        cardsList.push({
          title: `[${spec.code}] ${sc.title || 'Scenario Implementation'}`,
          description: `Feature: ${sc.feature || 'General'}\nGiven: ${sc.given}\nWhen: ${sc.when}\nThen: ${sc.then}`,
          storyPoints: 3,
          difficulty: 'Medium',
          tags: [spec.code, sc.feature || 'Gherkin'],
          subtasks: [
            `Implement preconditions: ${sc.given.slice(0, 40)}`,
            `Implement action logic: ${sc.when.slice(0, 40)}`,
            `Validate outcome: ${sc.then.slice(0, 40)}`
          ]
        });
      });
    } else {
      cardsList.push({
        title: `[${spec.code}] Implement ${spec.title}`,
        description: spec.overview || 'Implementation card generated from specification.',
        storyPoints: 5,
        difficulty: 'Medium',
        tags: [spec.code, 'SpecDev'],
        subtasks: [
          'Design database & API schema',
          'Develop core feature components',
          'Execute acceptance testing'
        ]
      });
    }
    return cardsList;
  };

  try {
    let cardsDataList: any[] = [];
    const aiClient = getGenAiClient();

    if (aiClient) {
      try {
        const systemInstruction = `You are an Agile Project Manager decomposing a technical specification into 3-5 actionable sprint Kanban cards in English.
Return exclusively valid JSON in format:
{
  "cards": [
    {
      "title": "Card title",
      "description": "Detailed implementation steps",
      "storyPoints": 1 | 2 | 3 | 5 | 8,
      "difficulty": "Easy" | "Medium" | "Hard",
      "tags": ["Tag1", "Tag2"],
      "subtasks": ["Subtask 1", "Subtask 2"]
    }
  ]
}`;

        const contents = `Decompose specification "${spec.title}" (${spec.code}):
Overview: ${spec.overview}
Technical Details: ${spec.technicalDetails}`;

        const response = await aiClient.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
          }
        });

        const parsed = JSON.parse(response.text || '{}');
        if (Array.isArray(parsed.cards) && parsed.cards.length > 0) {
          cardsDataList = parsed.cards;
        } else {
          cardsDataList = buildFallbackCards();
        }
      } catch (geminiErr: any) {
        console.log('[SmartPM Engine] Operating via fallback generator for spec-to-cards');
        cardsDataList = buildFallbackCards();
      }
    } else {
      cardsDataList = buildFallbackCards();
    }

    const createdCardIds: string[] = [];
    cardsDataList.forEach((cardData: any, idx: number) => {
      const newCardId = `card_spec_${Date.now()}_${idx}`;
      const newCard: Card = {
        id: newCardId,
        columnId: firstColId,
        title: cardData.title || `[${spec.code}] ${spec.title}`,
        description: cardData.description || '',
        storyPoints: cardData.storyPoints || 3,
        difficulty: cardData.difficulty || 'Medium',
        tags: Array.isArray(cardData.tags) ? [...cardData.tags, spec.code] : [spec.code],
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        position: idx,
        createdAt: new Date().toISOString(),
        linkedSpecIds: [spec.id]
      };

      db.cards.push(newCard);
      createdCardIds.push(newCardId);

      if (Array.isArray(cardData.subtasks)) {
        cardData.subtasks.forEach((stTitle: string, sIdx: number) => {
          db.subtasks.push({
            id: `sub_${newCardId}_${sIdx}`,
            cardId: newCardId,
            title: stTitle,
            isCompleted: false,
            createdAt: new Date().toISOString()
          });
        });
      }
    });

    spec.linkedCardIds = Array.from(new Set([...(spec.linkedCardIds || []), ...createdCardIds]));
    writeDb(db);

    return res.json({
      success: true,
      createdCardsCount: createdCardIds.length,
      linkedCardIds: createdCardIds,
      spec
    });
  } catch (error: any) {
    console.error('Spec to Cards Error:', error);
    return res.status(500).json({ error: 'Error converting specification to cards: ' + error.message });
  }
});

// ============================================================================
// PMO AI USE CASES API ENDPOINTS (PM_AI_UC Toolkit)
// ============================================================================

// 1. Meeting Minutes to Tasks
app.post('/api/ai/meeting-minutes', async (req, res) => {
  try {
    const { transcript, teamMembers } = req.body;
    if (!transcript || typeof transcript !== 'string') {
      return res.status(400).json({ error: 'Transcript string is required.' });
    }
    const result = await parseMeetingMinutes(transcript, teamMembers || []);
    res.json(result);
  } catch (err: any) {
    console.error('Meeting minutes AI Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Approve & Create Cards from Meeting Minutes
app.post('/api/ai/meeting-minutes/approve', (req, res) => {
  try {
    const { tasks, boardId, columnId } = req.body;
    if (!Array.isArray(tasks) || tasks.length === 0) {
      return res.status(400).json({ error: 'Tasks array is required.' });
    }
    const db = readDb();
    let targetColId = columnId;

    if (!targetColId && boardId) {
      const cols = db.columns.filter(c => c.boardId === boardId);
      const backlogCol = cols.find(c => c.name.toLowerCase().includes('backlog')) || cols.find(c => c.name.toLowerCase().includes('to do')) || cols[0];
      targetColId = backlogCol?.id;
    }

    if (!targetColId) {
      const defaultCol = db.columns[0];
      targetColId = defaultCol?.id;
    }

    const createdCards: Card[] = [];
    tasks.forEach((item: any, idx: number) => {
      const cardId = generateId('card_mmo');
      const newCard: Card = {
        id: cardId,
        columnId: targetColId,
        title: item.title || 'Untitled Action Item',
        description: item.description || '',
        storyPoints: typeof item.storyPoints === 'number' ? item.storyPoints : 3,
        difficulty: item.priority === 'High' ? 'Hard' : item.priority === 'Low' ? 'Easy' : 'Medium',
        tags: ['PMO-AI', 'Meeting-Action'],
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        position: idx,
        createdAt: new Date().toISOString()
      };

      // Assign member if matched
      if (item.assigneeName) {
        const matchedMember = DEFAULT_TEAM_MEMBERS.find(m => m.name.toLowerCase().includes(item.assigneeName.toLowerCase()));
        if (matchedMember) {
          newCard.responsibleId = matchedMember.id;
        }
      }

      db.cards.push(newCard);
      createdCards.push(newCard);

      if (Array.isArray(item.subtasks)) {
        item.subtasks.forEach((stTitle: string, sIdx: number) => {
          db.subtasks.push({
            id: generateId('sub_mmo'),
            cardId,
            title: stTitle,
            isCompleted: false,
            createdAt: new Date().toISOString()
          });
        });
      }
    });

    writeDb(db);
    logNotification(`Imported ${createdCards.length} action items from meeting minutes into Kanban board`, 'create', boardId);
    res.json({ success: true, count: createdCards.length, cards: createdCards });
  } catch (err: any) {
    console.error('Approve Meeting Minutes Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 2. Project Plan & WBS Generator
app.post('/api/ai/generate-plan', async (req, res) => {
  try {
    const { scope, projectType } = req.body;
    if (!scope || typeof scope !== 'string') {
      return res.status(400).json({ error: 'Project scope is required.' });
    }
    const result = await generateProjectPlan(scope, projectType || 'Software Engineering');
    res.json(result);
  } catch (err: any) {
    console.error('Generate Plan AI Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Import Plan into Board as Tasks and Phases
app.post('/api/ai/generate-plan/import', (req, res) => {
  try {
    const { plan, boardId } = req.body;
    if (!plan || !Array.isArray(plan.phases)) {
      return res.status(400).json({ error: 'Valid plan with phases is required.' });
    }
    const db = readDb();
    const board = db.boards.find(b => b.id === boardId) || db.boards[0];
    const cols = db.columns.filter(c => c.boardId === board?.id);
    const firstColId = cols[0]?.id || db.columns[0]?.id;

    let totalCardsCreated = 0;
    plan.phases.forEach((phase: any, pIdx: number) => {
      if (Array.isArray(phase.tasks)) {
        phase.tasks.forEach((t: any, tIdx: number) => {
          const cardId = generateId('card_wbs');
          const newCard: Card = {
            id: cardId,
            columnId: firstColId,
            title: `[${phase.phaseName.slice(0, 15)}] ${t.title}`,
            description: `${t.description}\n\nStream: ${phase.stream}\nPhase: ${phase.phaseName}`,
            storyPoints: t.storyPoints || 3,
            difficulty: t.priority === 'High' ? 'Hard' : 'Medium',
            tags: ['WBS-Plan', phase.stream || 'PMO'],
            dueDate: new Date(Date.now() + (pIdx + 1) * 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            position: tIdx,
            createdAt: new Date().toISOString()
          };
          db.cards.push(newCard);
          totalCardsCreated++;
        });
      }
    });

    writeDb(db);
    logNotification(`Imported WBS Plan "${plan.projectName}" (${totalCardsCreated} cards created)`, 'create', board?.id);
    res.json({ success: true, count: totalCardsCreated });
  } catch (err: any) {
    console.error('Import Plan Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 3. SOR Creation
app.post('/api/ai/generate-sor', async (req, res) => {
  try {
    const { promptInput, domain } = req.body;
    if (!promptInput || typeof promptInput !== 'string') {
      return res.status(400).json({ error: 'Prompt input is required.' });
    }
    const result = await generateSor(promptInput, domain || 'Software Engineering');
    res.json(result);
  } catch (err: any) {
    console.error('Generate SOR AI Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Import SOR into SpecDev Specifications
app.post('/api/ai/generate-sor/import-spec', (req, res) => {
  try {
    const { sor, projectId, boardId } = req.body;
    if (!sor || !sor.documentTitle) {
      return res.status(400).json({ error: 'Valid SOR object is required.' });
    }
    const db = readDb();
    const newSpecId = generateId('spec_sor');

    const scenarios = (sor.requirements || []).map((req: any, idx: number) => ({
      id: `sc_sor_${idx}`,
      title: req.title,
      feature: req.type || 'Functional',
      given: `Given the project requirement ${req.id} is specified`,
      when: `When the team implements and verifies "${req.title}"`,
      then: `Then ${req.acceptanceCriteria?.[0] || 'the requirement is fulfilled according to acceptance criteria.'}`,
      status: 'Pending' as const
    }));

    const newSpec: SpecDocument = {
      id: newSpecId,
      projectId: projectId || db.projects[0]?.id || 'p_default',
      boardId,
      title: sor.documentTitle,
      code: sor.suggestedSpecCode || `SPEC-SOR-${Date.now().toString().slice(-4)}`,
      category: 'Functional',
      status: 'Draft',
      currentVersion: sor.version || 'v1.0.0',
      versions: [
        {
          version: sor.version || 'v1.0.0',
          updatedAt: new Date().toISOString(),
          author: 'SmartPM PMO AI',
          changelog: 'Initial SOR requirement compilation'
        }
      ],
      overview: `${sor.businessContext}\n\nScope Overview: ${sor.scopeOverview}`,
      technicalDetails: (sor.requirements || [])
        .map((r: any) => `[${r.id}] ${r.title} (${r.type} - ${r.priority})\nDescription: ${r.description}`)
        .join('\n\n'),
      scenarios,
      linkedCardIds: [],
      author: 'SmartPM PMO AI',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    db.specs = db.specs || [];
    db.specs.push(newSpec);
    writeDb(db);
    logNotification(`Created SpecDev Specification "${newSpec.code}: ${newSpec.title}" from SOR AI Generator`, 'create', boardId);

    res.json({ success: true, spec: newSpec });
  } catch (err: any) {
    console.error('Import SOR Spec Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 4. Status Reporting Optimization
app.post('/api/ai/status-report', async (req, res) => {
  try {
    const { boardId } = req.body;
    const db = readDb();
    const board = db.boards.find(b => b.id === boardId) || db.boards[0];
    const columns = db.columns.filter(c => c.boardId === board?.id);
    const cards = db.cards.filter(card => columns.some(col => col.id === card.columnId));
    const specs = (db.specs || []).filter(s => s.boardId === board?.id || s.projectId === board?.projectId);

    const result = await generateStatusReport({
      name: board?.name || 'SmartPM Board',
      cards,
      columns,
      specs
    });

    res.json(result);
  } catch (err: any) {
    console.error('Status Report AI Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 5. Project Document Compiler
app.post('/api/ai/compile-doc', async (req, res) => {
  try {
    const { boardId, notes } = req.body;
    const db = readDb();
    const board = db.boards.find(b => b.id === boardId) || db.boards[0];
    const columns = db.columns.filter(c => c.boardId === board?.id);
    const cards = db.cards.filter(card => columns.some(col => col.id === card.columnId));
    const specs = (db.specs || []).filter(s => s.boardId === board?.id || s.projectId === board?.projectId);

    const result = await compileProjectDocument(
      {
        name: board?.name || 'SmartPM Project',
        cards,
        columns,
        specs,
        phases: board?.phases || []
      },
      notes || ''
    );

    res.json(result);
  } catch (err: any) {
    console.error('Compile Doc AI Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// P3 Integration Webhook Simulator Endpoint
app.post('/api/integrations/webhook', (req, res) => {
  try {
    const { eventType, cardId, commitMessage, author, branch, targetColumnId } = req.body;
    const db = readDb();
    const card = db.cards.find(c => c.id === cardId);

    if (!card) {
      return res.status(404).json({ error: 'Target card not found.' });
    }

    const col = db.columns.find(c => c.id === card.columnId);
    let targetCol = targetColumnId ? db.columns.find(c => c.id === targetColumnId) : null;

    if (!targetCol) {
      // Default auto-transition: move to Done or Review if PR merged / push
      const doneCol = db.columns.filter(c => c.boardId === col?.boardId).pop();
      if (doneCol) targetCol = doneCol;
    }

    if (targetCol) {
      card.columnId = targetCol.id;
    }

    // Add webhook audit comment
    const commentId = `cmt_wh_${Date.now()}`;
    const commentText = `🤖 [P3 GitHub Integration] Event: ${eventType} | Branch: ${branch || 'main'} by ${author || 'CI/CD Bot'}\nCommit: "${commitMessage || 'Automated commit'}"`;

    db.comments = db.comments || [];
    db.comments.push({
      id: commentId,
      cardId: card.id,
      author: 'GitHub Bot (P3)',
      text: commentText,
      createdAt: new Date().toISOString()
    });

    // Create system notification
    db.notifications = db.notifications || [];
    db.notifications.unshift({
      id: `notif_${Date.now()}`,
      message: `P3 Integration: Webhook triggered for "${card.title}". Card moved to ${targetCol?.name || 'updated column'}. ${commentText}`,
      createdAt: new Date().toISOString(),
      type: 'update',
      read: false
    });

    writeDb(db);
    res.json({ success: true, card, commentText, newColumnTitle: targetCol?.name });
  } catch (err: any) {
    console.error('Webhook Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// P3.EXPRESS METHODOLOGY ENDPOINTS
// ============================================================================

function ensureP3Workspace(db: any, projectId: string): P3Workspace {
  db.p3Workspaces = db.p3Workspaces || {};
  if (!db.p3Workspaces[projectId]) {
    const proj = db.projects.find((p: Project) => p.id === projectId);
    db.p3Workspaces[projectId] = createInitialP3Workspace(projectId, proj?.name || 'Project');
    writeDb(db);
  }
  return db.p3Workspaces[projectId];
}

app.get('/api/p3/:projectId', (req, res) => {
  try {
    const db = readDb();
    const workspace = ensureP3Workspace(db, req.params.projectId);
    res.json(workspace);
  } catch (err: any) {
    res.status(500).json({ error: 'Error loading P3.express workspace' });
  }
});

app.put('/api/p3/:projectId/activity/:code', (req, res) => {
  try {
    const { projectId, code } = req.params;
    const { status, notes, checklistDone, gateDecision, gateReason } = req.body;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    const existing = ws.activities[code] || { code, status: 'pending' };
    ws.activities[code] = {
      ...existing,
      ...(status !== undefined ? { status } : {}),
      ...(notes !== undefined ? { notes } : {}),
      ...(checklistDone !== undefined ? { checklistDone } : {}),
      ...(gateDecision !== undefined ? { gateDecision } : {}),
      ...(gateReason !== undefined ? { gateReason } : {}),
      updatedAt: new Date().toISOString()
    };
    writeDb(db);
    if (gateDecision && gateDecision !== 'pending') {
      logNotification(`Sponsor recorded ${gateDecision.toUpperCase()} decision at gate ${code}`, 'update');
    }
    res.json(ws);
  } catch (err: any) {
    res.status(500).json({ error: 'Error updating P3 activity' });
  }
});

app.post('/api/p3/:projectId/cycle/advance', (req, res) => {
  try {
    const { projectId } = req.params;
    const { cycleType } = req.body; // 'weekly' | 'monthly'
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    const now = new Date().toISOString();

    if (cycleType === 'monthly') {
      ws.monthlyCycleNumber = (ws.monthlyCycleNumber || 1) + 1;
      ws.weeklyCycleNumber = 1;
      ['B01', 'B02', 'B03', 'B04', 'B05', 'C01', 'C02', 'C03', 'C04', 'D01', 'D02', 'E01', 'E02', 'E03'].forEach(c => {
        ws.activities[c] = {
          code: c,
          status: c === 'B01' ? 'in_progress' : 'pending',
          checklistDone: [],
          gateDecision: c === 'B03' ? 'pending' : undefined,
          updatedAt: now
        };
      });
    } else {
      ws.weeklyCycleNumber = (ws.weeklyCycleNumber || 1) + 1;
      ['C01', 'C02', 'C03', 'C04'].forEach(c => {
        ws.activities[c] = {
          code: c,
          status: c === 'C01' ? 'in_progress' : 'pending',
          checklistDone: [],
          updatedAt: now
        };
      });
    }

    ws.currentCycleLabel = `Month ${ws.monthlyCycleNumber} · Week ${ws.weeklyCycleNumber}`;
    writeDb(db);
    logNotification(`Advanced to ${ws.currentCycleLabel}`, 'update');
    res.json(ws);
  } catch (err: any) {
    res.status(500).json({ error: 'Error advancing cycle' });
  }
});

app.put('/api/p3/:projectId/description', (req, res) => {
  try {
    const { projectId } = req.params;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    ws.projectDescription = {
      ...ws.projectDescription,
      ...req.body,
      updatedAt: new Date().toISOString()
    };
    writeDb(db);
    logNotification('Updated P3.express Project Description (A04)', 'update');
    res.json(ws);
  } catch (err: any) {
    res.status(500).json({ error: 'Error saving Project Description' });
  }
});

app.post('/api/p3/:projectId/deliverables', (req, res) => {
  try {
    const { projectId } = req.params;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    const now = new Date().toISOString();
    const newItem = {
      id: generateId('del'),
      parentId: req.body.parentId || null,
      title: req.body.title?.trim() || 'Untitled Deliverable',
      description: req.body.description || '',
      dependencies: Array.isArray(req.body.dependencies) ? req.body.dependencies : [],
      priority: req.body.priority || 'P1',
      custodianId: req.body.custodianId || null,
      cycleTag: req.body.cycleTag || `Month ${ws.monthlyCycleNumber}`,
      linkedCardIds: Array.isArray(req.body.linkedCardIds) ? req.body.linkedCardIds : [],
      acceptanceStatus: req.body.acceptanceStatus || 'pending',
      createdAt: now,
      updatedAt: now
    };
    ws.deliverables.push(newItem);
    writeDb(db);
    logNotification(`Added deliverable "${newItem.title}" to Deliverables Map`, 'create');
    res.status(201).json({ deliverable: newItem, workspace: ws });
  } catch (err: any) {
    res.status(500).json({ error: 'Error creating deliverable' });
  }
});

app.put('/api/p3/:projectId/deliverables/:id', (req, res) => {
  try {
    const { projectId, id } = req.params;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    const idx = ws.deliverables.findIndex(d => d.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Deliverable not found' });

    const prevStatus = ws.deliverables[idx].acceptanceStatus;
    ws.deliverables[idx] = {
      ...ws.deliverables[idx],
      ...req.body,
      updatedAt: new Date().toISOString()
    };

    // Sync acceptance status to linked Kanban cards if changed (D02 / F01)
    if (req.body.acceptanceStatus && req.body.acceptanceStatus !== prevStatus) {
      const linkedIds = ws.deliverables[idx].linkedCardIds || [];
      db.cards.forEach(c => {
        if (linkedIds.includes(c.id)) {
          c.acceptanceStatus = req.body.acceptanceStatus;
        }
      });
    }

    writeDb(db);
    if (req.body.acceptanceStatus && req.body.acceptanceStatus !== prevStatus) {
      logNotification(`Deliverable "${ws.deliverables[idx].title}" marked ${req.body.acceptanceStatus.replace('_', ' ')} (D02)`, 'update');
    }
    res.json(ws);
  } catch (err: any) {
    res.status(500).json({ error: 'Error updating deliverable' });
  }
});

app.delete('/api/p3/:projectId/deliverables/:id', (req, res) => {
  try {
    const { projectId, id } = req.params;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    ws.deliverables = ws.deliverables.filter(d => d.id !== id && d.parentId !== id);
    writeDb(db);
    res.json(ws);
  } catch (err: any) {
    res.status(500).json({ error: 'Error deleting deliverable' });
  }
});

app.post('/api/p3/:projectId/deliverables/sync-from-cards', (req, res) => {
  try {
    const { projectId } = req.params;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    const projectBoardIds = db.boards.filter(b => b.projectId === projectId).map(b => b.id);
    const projectColIds = db.columns.filter(c => projectBoardIds.includes(c.boardId)).map(c => c.id);
    const projectCards = db.cards.filter(c => projectColIds.includes(c.columnId));

    const now = new Date().toISOString();
    const grouped = new Map<string, Card[]>();
    projectCards.forEach(c => {
      const groupName = c.stream || c.epic || 'Core Product Deliverables';
      if (!grouped.has(groupName)) grouped.set(groupName, []);
      grouped.get(groupName)!.push(c);
    });

    let addedCount = 0;
    grouped.forEach((groupCards, groupName) => {
      let parentNode = ws.deliverables.find(d => !d.parentId && d.title.toLowerCase() === groupName.toLowerCase());
      if (!parentNode) {
        parentNode = {
          id: generateId('del'),
          parentId: null,
          title: groupName,
          description: `Deliverable package covering ${groupCards.length} board items`,
          dependencies: [],
          priority: 'P1',
          custodianId: null,
          cycleTag: `Month ${ws.monthlyCycleNumber}`,
          linkedCardIds: groupCards.map(c => c.id),
          acceptanceStatus: 'pending',
          createdAt: now,
          updatedAt: now
        };
        ws.deliverables.push(parentNode);
        addedCount++;
      } else {
        const mergedIds = new Set([...(parentNode.linkedCardIds || []), ...groupCards.map(c => c.id)]);
        parentNode.linkedCardIds = Array.from(mergedIds);
        parentNode.updatedAt = now;
      }
    });

    writeDb(db);
    logNotification(`Synchronized ${addedCount} deliverable groups from ${projectCards.length} board cards`, 'create');
    res.json({ addedCount, workspace: ws });
  } catch (err: any) {
    res.status(500).json({ error: 'Error syncing deliverables from board cards' });
  }
});

app.post('/api/p3/:projectId/followup', (req, res) => {
  try {
    const { projectId } = req.params;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    const now = new Date().toISOString();
    const item = {
      id: generateId('fu'),
      type: req.body.type || 'Risk',
      title: req.body.title?.trim() || 'Follow-Up Item',
      eventDescription: req.body.eventDescription || '',
      actionableResponse: req.body.actionableResponse || '',
      custodianId: req.body.custodianId || null,
      thresholdDate: req.body.thresholdDate || null,
      severity: req.body.severity || 'Medium',
      escalateToSponsor: !!req.body.escalateToSponsor,
      status: req.body.status || 'Open',
      sourceActivity: req.body.sourceActivity || 'D01',
      createdAt: now,
      updatedAt: now
    };
    ws.followUps.unshift(item);
    writeDb(db);
    logNotification(`Logged ${item.type}: "${item.title}" in Follow-Up Register`, 'create');
    res.status(201).json({ item, workspace: ws });
  } catch (err: any) {
    res.status(500).json({ error: 'Error adding Follow-Up item' });
  }
});

app.put('/api/p3/:projectId/followup/:id', (req, res) => {
  try {
    const { projectId, id } = req.params;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    const idx = ws.followUps.findIndex(f => f.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Follow-Up item not found' });
    ws.followUps[idx] = {
      ...ws.followUps[idx],
      ...req.body,
      updatedAt: new Date().toISOString()
    };
    writeDb(db);
    res.json(ws);
  } catch (err: any) {
    res.status(500).json({ error: 'Error updating Follow-Up item' });
  }
});

app.delete('/api/p3/:projectId/followup/:id', (req, res) => {
  try {
    const { projectId, id } = req.params;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    ws.followUps = ws.followUps.filter(f => f.id !== id);
    writeDb(db);
    res.json(ws);
  } catch (err: any) {
    res.status(500).json({ error: 'Error deleting Follow-Up item' });
  }
});

app.post('/api/p3/:projectId/health/peer-review', (req, res) => {
  try {
    const { projectId } = req.params;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    const entry = {
      id: generateId('pr'),
      gateCode: req.body.gateCode || 'B02',
      cycleLabel: req.body.cycleLabel || ws.currentCycleLabel,
      reviewerName: req.body.reviewerName || 'Peer Reviewer',
      score: Math.min(10, Math.max(1, Number(req.body.score) || 8)),
      rootCauseNotes: req.body.rootCauseNotes || '',
      createdAt: new Date().toISOString()
    };
    ws.peerReviews.unshift(entry);
    writeDb(db);
    logNotification(`Recorded peer review (${entry.gateCode}: ${entry.score}/10) in Health Register`, 'create');
    res.status(201).json(ws);
  } catch (err: any) {
    res.status(500).json({ error: 'Error recording peer review' });
  }
});

app.post('/api/p3/:projectId/health/satisfaction', (req, res) => {
  try {
    const { projectId } = req.params;
    const { surveyType, cycleLabel, alignmentScore, communicationScore, progressScore, feedbackNote } = req.body;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    const now = new Date().toISOString();
    const label = cycleLabel || `Month ${ws.monthlyCycleNumber}`;
    const type = surveyType || 'Monthly (E01)';

    let survey = ws.satisfactionSurveys.find(s => s.cycleLabel === label && s.surveyType === type);
    if (!survey) {
      survey = {
        id: generateId('surv'),
        cycleLabel: label,
        surveyType: type,
        responses: [],
        createdAt: now
      };
      ws.satisfactionSurveys.unshift(survey);
    }

    // Store strictly anonymous response with no respondent identity
    survey.responses.push({
      alignmentScore: Math.min(5, Math.max(1, Number(alignmentScore) || 4)),
      communicationScore: Math.min(5, Math.max(1, Number(communicationScore) || 4)),
      progressScore: Math.min(5, Math.max(1, Number(progressScore) || 4)),
      feedbackNote: feedbackNote ? String(feedbackNote).trim() : undefined,
      submittedAt: now
    });

    writeDb(db);
    logNotification(`Anonymous satisfaction rating recorded for ${label}`, 'create');
    res.status(201).json(ws);
  } catch (err: any) {
    res.status(500).json({ error: 'Error submitting anonymous satisfaction rating' });
  }
});

app.post('/api/p3/:projectId/communications', (req, res) => {
  try {
    const { projectId } = req.params;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    const entry = {
      id: generateId('comm'),
      activityCode: req.body.activityCode || 'C04',
      audience: req.body.audience || 'All Project Stakeholders',
      subject: req.body.subject?.trim() || 'Focused Project Update',
      message: req.body.message?.trim() || '',
      achievements: req.body.achievements?.trim() || '',
      senderRole: req.body.senderRole || 'Project Manager',
      sentAt: new Date().toISOString()
    };
    ws.communications.unshift(entry);
    writeDb(db);
    logNotification(`Published Focused Communication (${entry.activityCode}): "${entry.subject}"`, 'create');
    res.status(201).json(ws);
  } catch (err: any) {
    res.status(500).json({ error: 'Error logging communication' });
  }
});

app.put('/api/p3/:projectId/benefits', (req, res) => {
  try {
    const { projectId } = req.params;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    ws.benefitsEvaluation = {
      ...ws.benefitsEvaluation,
      ...req.body,
      updatedAt: new Date().toISOString()
    };
    writeDb(db);
    logNotification('Updated Post-Project Benefits Evaluation (G01/G02)', 'update');
    res.json(ws);
  } catch (err: any) {
    res.status(500).json({ error: 'Error updating benefits evaluation' });
  }
});

app.post('/api/p3/:projectId/archive', (req, res) => {
  try {
    const { projectId } = req.params;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    ws.archivedSnapshotAt = new Date().toISOString();
    if (ws.activities['F04']) {
      ws.activities['F04'].status = 'completed';
      ws.activities['F04'].updatedAt = ws.archivedSnapshotAt;
    }
    writeDb(db);
    logNotification('Created read-only P3.express Project Archive snapshot (F04)', 'update');
    res.json(ws);
  } catch (err: any) {
    res.status(500).json({ error: 'Error archiving project' });
  }
});

app.post('/api/p3/:projectId/ai/assist', async (req, res) => {
  try {
    const { projectId } = req.params;
    const { actionType, activityCode, userNotes } = req.body;
    const db = readDb();
    const ws = ensureP3Workspace(db, projectId);
    const project = db.projects.find(p => p.id === projectId);
    const boardIds = db.boards.filter(b => b.projectId === projectId).map(b => b.id);
    const columns = db.columns.filter(c => boardIds.includes(c.boardId));
    const colIds = columns.map(c => c.id);
    const cards = db.cards.filter(c => colIds.includes(c.columnId));

    const result = await runP3AiAssist({
      actionType,
      projectName: project?.name || 'Project',
      workspace: ws,
      cards,
      columns,
      activityCode,
      userNotes
    });

    res.json({ result });
  } catch (err: any) {
    console.error('[P3 AI Assist Error]:', err);
    res.status(500).json({ error: err?.message || 'AI assist request failed.' });
  }
});

// --- SYSTEM RESET ENDPOINT ---
app.post('/api/reset', (req, res) => {
  try {
    const freshDb = resetToDefault();
    res.json({ success: true, message: 'Database successfully reset to default setup.', db: freshDb });
  } catch (err: any) {
    console.error('Database Reset Error:', err);
    res.status(500).json({ error: 'Database Reset Error: ' + err.message });
  }
});


// ============================================================================
// VITE INTEGRATION & SERVER STARTUP
// ============================================================================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SmartPM server running at http://localhost:${PORT}`);
  });
}

startServer();
