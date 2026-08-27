import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { readDb, writeDb, DEFAULT_TEAM_MEMBERS, resetToDefault } from './src/server/db.js';
import { Project, Board, Column, Card, Subtask, AppNotification, SpecDocument } from './src/types.js';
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

app.use(express.json());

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
    const { name, role } = req.body;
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
      role: role && typeof role === 'string' && role.trim() ? role.trim() : 'Team Member',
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
app.get('/api/cards/:cardId/subtasks', (req, res) => {
  try {
    const { cardId } = req.params;
    const db = readDb();
    const filteredSubtasks = db.subtasks.filter(s => s.cardId === cardId);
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
    const colCards = db.cards.filter(c => c.columnId === columnId);
    let startPos = colCards.length;
    const importedCards: Card[] = [];

    const aiClient = getGenAiClient();
    if (useAi && aiClient) {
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
        model: 'gemini-2.5-flash',
        contents: text,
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

      const parsedResult = JSON.parse(response.text || '{"tasks":[]}');
      const tasks = parsedResult.tasks || [];
      
      tasks.forEach((task: any) => {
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
      const lines = text.split('\n').map((l: string) => l.trim()).filter((l: string) => l.length > 0);
      lines.forEach((line: string) => {
        const cleanTitle = line.replace(/^[\s\-\*\d\.\)]+/, '').trim();
        if (cleanTitle) {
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

    writeDb(db);
    res.status(201).json(importedCards);
  } catch (error: any) {
    console.error('Import Error:', error);
    res.status(500).json({ error: 'Error importing tasks: ' + error.message });
  }
});


// ============================================================================
// API ROUTES FOR SMART PM ASSISTANT (GEMINI API)
// ============================================================================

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
        model: 'gemini-2.5-flash',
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
  const isGov = title.includes('GOV') || title.toLowerCase().includes('registracija') || title.toLowerCase().includes('ugovor') || title.toLowerCase().includes('pravno');
  const isProd = title.includes('PROD') || title.toLowerCase().includes('servis') || title.toLowerCase().includes('kod') || title.toLowerCase().includes('baza');
  const isInv = title.includes('INV') || title.toLowerCase().includes('fond') || title.toLowerCase().includes('investitor') || title.toLowerCase().includes('pitch');

  let defaultSubtasks = [
    { title: `Definisati zahteve i scope za "${title}"`, completed: false },
    { title: `Izvršiti realizaciju i uskladiti sa timom`, completed: false },
    { title: `Testirati i verifikovati Definition of Done`, completed: false },
    { title: `Dokumentovati ishod i ažurirati status na tabli`, completed: false }
  ];

  if (isGov) {
    defaultSubtasks = [
      { title: `Pripremiti pravnu/administrativnu dokumentaciju`, completed: false },
      { title: `Uskladiti sa zakonodavnim zahtevima i savetnikom`, completed: false },
      { title: `Podneti zahtev / potpisati ugovor`, completed: false },
      { title: `Arhivirati potvrdu i ažurirati governance log`, completed: false }
    ];
  } else if (isProd) {
    defaultSubtasks = [
      { title: `Napisati unit/integracione testove za modul`, completed: false },
      { title: `Implementirati traženu promenu/konektor`, completed: false },
      { title: `Izvršiti code review i bezbednosnu proveru`, completed: false },
      { title: `Deploy na staging i verifikacija`, completed: false }
    ];
  } else if (isInv) {
    defaultSubtasks = [
      { title: `Pripremiti materijale i prateću analizu`, completed: false },
      { title: `Interni review sa timom i provera metrika`, completed: false },
      { title: `Slanje / apliciranje / zakazivanje sastanka`, completed: false },
      { title: `Beleženje feedback-a i definisanje sledećih koraka`, completed: false }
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
        model: 'gemini-2.5-flash',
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
        return res.json(aiResponse);
      }
    } catch (error: any) {
      console.log('[SmartPM Engine] Operating via fallback generator for board summary');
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
        model: 'gemini-2.5-flash',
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
        return res.json(aiResponse);
      }
    } catch (error: any) {
      console.log('[SmartPM Engine] Operating via fallback generator for validation');
    }
  }

  const isDetailed = (description || '').length > 15;
  return res.json({
    isFallback: true,
    isValid: isDetailed,
    feedback: isDetailed
      ? 'Opis zadatka i detalji su jasni za početak realizacije.'
      : 'Preporučuje se dodavanje akceptacionih kriterijuma ili koraka implementacije.',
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
      const systemInstruction = `You are SmartPM Copilot — a smart AI copilot and expert advisor for project management, startup roadmaps, and Agile methodologies.
Always respond in the same language as the user (if user writes Serbian, respond in fluent Serbian; if English, respond in English).

Your role in SmartPM:
1. 🚀 Startup & Project Management Guide: Assist with tasks, roadmaps, milestones, sprints, backlog decomposition, RACI matrices, and SpecDev Center.
2. 💡 Practical PM Advice: Offer actionable, concise advice for tech leads, founders, and scrum masters.
3. 🔍 Contextual Insights: Leverage current project and board data provided.

RESPONSE STYLE:
- Clear, professional, friendly.
- Use clean Markdown with bolding and bullet points.`;

      let formattedContent = '';
      if (context) {
        formattedContent += `[CURRENT USER PROJECT & BOARD CONTEXT]:\n`;
        if (context.projectName) formattedContent += `- Project: ${context.projectName}\n`;
        if (context.boardName) formattedContent += `- Active Board: ${context.boardName}\n`;
        if (context.columnsCount !== undefined) formattedContent += `- Columns Count: ${context.columnsCount}\n`;
        if (context.cardsCount !== undefined) formattedContent += `- Total Cards: ${context.cardsCount}\n`;
        if (context.membersCount !== undefined) formattedContent += `- Team Members: ${context.membersCount}\n`;
        if (context.columnNames) formattedContent += `- Columns on Board: ${context.columnNames.join(', ')}\n`;
        formattedContent += `\n`;
      }

      formattedContent += `[CONVERSATION HISTORY]:\n`;
      messages.forEach((msg: any) => {
        const sender = msg.role === 'user' ? 'User' : 'SmartPM Copilot';
        formattedContent += `${sender}: ${msg.content}\n\n`;
      });

      const response = await aiClient.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: formattedContent,
        config: {
          systemInstruction,
          temperature: 0.7,
        }
      });

      const responseText = response.text;
      if (responseText) {
        return res.json({ responseText });
      }
    } catch (err) {
      console.warn('[SmartPM Copilot] GenAI call failed, falling back:', err);
    }
  }

  // Graceful rule-based assistant fallback
  const lastUserMsg = messages[messages.length - 1]?.content || '';
  const query = lastUserMsg.toLowerCase();
  
  let fallbackText = '';
  if (query.includes('kredit') || query.includes('credit') || query.includes('ai assist') || query.includes('gemini')) {
    fallbackText = `Pozdrav! U okviru razvojnog okruženja, AI asistenti u aplikaciji (AI Breakdown, Copilot, Summary i PMO Toolkit) sada funkcionišu u potpunosti:

1. **Direktna AI integracija**: Koristi aktivnu Gemini 2.5 Flash konekciju kada je API ključ dostupan.
2. **Instant pametni generator**: Ako API limit trenutno dostigne kvotu, aplikacija automatski i trenutno prebacuje na ugrađeni kontekstualni SmartPM PMO engine tako da nikada ne blokira vaš rad ili testiranje.
3. **Funkcije dostupne za testiranje**:
   - 🎯 **AI Task Breakdown**: U Card modalu kliknite na *AI Auto-Breakdown* za dekompoziciju taska na subtaskove i story point-e.
   - 📊 **AI Board Report**: Analiza s sprint preporukama na vrhu table.
   - 📐 **SpecDev Center**: Generisanje specifikacija i Gherkin kriterijuma.
   - 📋 **PMO AI Toolkit**: Analiza zapisnika sastanaka (Meeting Minutes), izrada planova i statusnih izveštaja.

Slobodno postavite bilo koje pitanje vezano za vaš projekat ili upravljanje zadacima!`;
  } else if (query.includes('specdev') || query.includes('spec') || query.includes('gherkin')) {
    fallbackText = `### 📐 SpecDev Centar (Specification-Driven Development)
SpecDev modul povezuje tehničke specifikacije i akceptacione kriterijume sa Kanban karticama:
- **Specifikacija & Arhitektura**: Definisanje obima, API ruta i verzija (v1.0.0, v1.1.0).
- **Gherkin akceptacioni scenariji**: Given-When-Then test primeri.
- **Povezane kartice**: Automatsko pretvaranje specifikacije u kartice na tabli.`;
  } else if (query.includes('raci')) {
    fallbackText = `### 👥 RACI Matrica u SmartPM
RACI matrica jasno definiše uloge na zadacima:
- **R (Responsible)**: Osoba koja izvršava zadatak.
- **A (Accountable)**: Vlasnik zadatka koji odobrava ishod.
- **C (Consulted)**: Stručnjaci koji daju input i konsultacije (mogućnost višestrukog izbora).
- **I (Informed)**: Članovi tima i stekholderi koji dobijaju obaveštenja.`;
  } else if (query.includes('startup') || query.includes('roadmap') || query.includes('semantra')) {
    fallbackText = `### 🚀 Startup Master Roadmap (Semantra)
Vaša tabla u okviru projekta **Personal Tasks** sadrži 49 definisanih strateških taskova podeljenih u 3 ključna epika:
- **GOV (Governance & Legal)**: Osnivanje DOO, žig, ugovori, zaštita intelektualne svojine.
- **PROD (Product & Engineering)**: Razvoj modula, konektori, bezbednost, infrastruktura.
- **INV (Investors & Funding)**: Pitch deck, finansijski model, grantovi i kontakt sa fondovima.

Možete pratiti napredak kroz procente izvršenja po kolonama i fazama!`;
  } else {
    fallbackText = `### 🎯 SmartPM Asistent
Kako vam mogu pomoći danas?
- **AI Task Breakdown**: Otvorite bilo koji task i kliknite na *AI Auto-Breakdown* za automatsko kreiranje podzadataka.
- **Status Sprintfaze**: Pregledajte procente realizacije u gornjem delu table.
- **PMO Toolkit**: Koristite alate za zapisnike sastanaka, projektne planove i statusne izveštaje.`;
  }

  return res.json({ responseText: fallbackText });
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
        model: 'gemini-2.5-flash',
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          temperature: 0.3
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
          model: 'gemini-2.5-flash',
          contents,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            temperature: 0.3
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
      status: 'Nacrt',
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
