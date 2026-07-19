import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { readDb, writeDb } from './src/server/db.js';
import { Board, Column, Card, Subtask, AppNotification } from './src/types.js';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Inicijalizacija Google GenAI SDK-a
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Helper za generisanje jedinstvenih ID-eva
function generateId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).substring(2, 11)}`;
}

// Helpers za pronalaženje boardId-a za razne entitete
function getBoardIdForColumn(db: any, columnId: string): string | undefined {
  const col = db.columns.find((c: any) => c.id === columnId);
  return col?.boardId;
}

function getBoardIdForCard(db: any, cardId: string): string | undefined {
  const card = db.cards.find((c: any) => c.id === cardId);
  if (!card) return undefined;
  return getBoardIdForColumn(db, card.columnId);
}

// Helper za perzistenciju obaveštenja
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
    db.notifications.unshift(notification); // Dodaj na početak
    if (db.notifications.length > 100) {
      db.notifications = db.notifications.slice(0, 100);
    }
    writeDb(db);
  } catch (error) {
    console.error('Greška pri logovanju obaveštenja:', error);
  }
}

// ============================================================================
// API RUTE ZA PROJEKAT (CRUD)
// ============================================================================

// --- BOARD ENDPOINTS ---
app.get('/api/boards', (req, res) => {
  try {
    const db = readDb();
    res.json(db.boards);
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri čitanju tabli' });
  }
});

app.post('/api/boards', (req, res) => {
  try {
    const { name } = req.body;
    if (!name || typeof name !== 'string') {
      return res.status(400).json({ error: 'Ime table je obavezno' });
    }
    const db = readDb();
    const newBoard: Board = {
      id: generateId('b'),
      name,
      createdAt: new Date().toISOString()
    };
    db.boards.push(newBoard);

    // Automatsko kreiranje podrazumevanih kolona za novu tablu
    const defaultCols = ['Backlog', 'To Do', 'In Progress', 'Done'];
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
    logNotification(`Kreirana je nova tabla "${newBoard.name}"`, 'create', newBoard.id);
    res.status(201).json(newBoard);
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri kreiranju table' });
  }
});

app.delete('/api/boards/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = readDb();
    const boardToDelete = db.boards.find(b => b.id === id);
    if (boardToDelete) {
      logNotification(`Tabla "${boardToDelete.name}" je trajno obrisana`, 'delete', id);
    }
    db.boards = db.boards.filter(b => b.id !== id);
    // Kaskadno brisanje kolona, kartica i subtaskova
    const colsToDelete = db.columns.filter(c => c.boardId === id).map(c => c.id);
    db.columns = db.columns.filter(c => c.boardId !== id);
    
    const cardsToDelete = db.cards.filter(c => colsToDelete.includes(c.columnId)).map(c => c.id);
    db.cards = db.cards.filter(c => !colsToDelete.includes(c.columnId));
    db.subtasks = db.subtasks.filter(s => !cardsToDelete.includes(s.cardId));

    writeDb(db);
    res.json({ message: 'Tabla uspešno obrisana' });
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri brisanju table' });
  }
});

app.put('/api/boards/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, sponsor, budget, description, phases, members } = req.body;
    const db = readDb();
    const boardIndex = db.boards.findIndex(b => b.id === id);
    if (boardIndex === -1) {
      return res.status(404).json({ error: 'Tabla nije pronađena' });
    }

    if (name !== undefined) db.boards[boardIndex].name = name;
    if (sponsor !== undefined) db.boards[boardIndex].sponsor = sponsor;
    if (budget !== undefined) db.boards[boardIndex].budget = budget;
    if (description !== undefined) db.boards[boardIndex].description = description;
    if (phases !== undefined) db.boards[boardIndex].phases = phases;
    if (members !== undefined) db.boards[boardIndex].members = members;

    writeDb(db);
    logNotification(`Ažurirani su podaci na tabli "${db.boards[boardIndex].name}"`, 'update', id);
    res.json(db.boards[boardIndex]);
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri ažuriranju table' });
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
    res.status(500).json({ error: 'Greška pri čitanju kolona' });
  }
});

app.post('/api/columns', (req, res) => {
  try {
    const { boardId, name } = req.body;
    if (!boardId || !name) {
      return res.status(400).json({ error: 'boardId i name su obavezni' });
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
    logNotification(`Kreirana je nova kolona "${newCol.name}"`, 'create', boardId);
    res.status(201).json(newCol);
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri kreiranju kolone' });
  }
});

app.put('/api/columns/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, position } = req.body;
    const db = readDb();
    const colIndex = db.columns.findIndex(c => c.id === id);
    if (colIndex === -1) {
      return res.status(404).json({ error: 'Kolona nije pronađena' });
    }
    if (name !== undefined) db.columns[colIndex].name = name;
    if (position !== undefined) db.columns[colIndex].position = position;
    const boardId = db.columns[colIndex].boardId;
    writeDb(db);
    logNotification(`Kolona "${db.columns[colIndex].name}" je ažurirana`, 'update', boardId);
    res.json(db.columns[colIndex]);
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri ažuriranju kolone' });
  }
});

app.delete('/api/columns/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = readDb();
    const colToDelete = db.columns.find(c => c.id === id);
    if (colToDelete) {
      logNotification(`Kolona "${colToDelete.name}" je obrisana`, 'delete', colToDelete.boardId);
    }
    db.columns = db.columns.filter(c => c.id !== id);
    const cardsToDelete = db.cards.filter(c => c.columnId === id).map(c => c.id);
    db.cards = db.cards.filter(c => c.columnId !== id);
    db.subtasks = db.subtasks.filter(s => !cardsToDelete.includes(s.cardId));
    writeDb(db);
    res.json({ message: 'Kolona uspešno obrisana' });
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri brisanju kolone' });
  }
});

// --- CARD ENDPOINTS ---
app.get('/api/columns/:columnId/cards', (req, res) => {
  try {
    const { columnId } = req.params;
    const db = readDb();
    const filteredCards = db.cards
      .filter(c => c.columnId === columnId)
      .sort((a, b) => a.position - b.position);
    res.json(filteredCards);
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri čitanju kartica' });
  }
});

app.post('/api/cards', (req, res) => {
  try {
    const { columnId, title, description, tags, dueDate, storyPoints, difficulty } = req.body;
    if (!columnId || !title) {
      return res.status(400).json({ error: 'columnId i title su obavezni' });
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
      createdAt: new Date().toISOString()
    };
    db.cards.push(newCard);
    writeDb(db);
    const boardId = getBoardIdForColumn(db, columnId);
    logNotification(`Kreirana je nova kartica "${newCard.title}"`, 'create', boardId);
    res.status(201).json(newCard);
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri kreiranju kartice' });
  }
});

app.put('/api/cards/:id', (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const db = readDb();
    const cardIndex = db.cards.findIndex(c => c.id === id);
    if (cardIndex === -1) {
      return res.status(404).json({ error: 'Kartica nije pronađena' });
    }

    const cardBefore = db.cards[cardIndex];
    const boardId = getBoardIdForColumn(db, cardBefore.columnId);

    // Spremamo stare i nove RACI uloge za poređenje
    let isRaciUpdate = false;
    let raciParts: string[] = [];

    const findMemberName = (mId: string) => {
      const board = db.boards.find(b => b.id === boardId);
      const member = board?.members?.find(m => m.id === mId);
      return member ? member.name : 'Niko';
    };

    if (updates.responsibleId !== undefined && updates.responsibleId !== cardBefore.responsibleId) {
      isRaciUpdate = true;
      const name = updates.responsibleId ? findMemberName(updates.responsibleId) : 'Niko';
      raciParts.push(`Odgovoran (R): ${name}`);
    }
    if (updates.accountableId !== undefined && updates.accountableId !== cardBefore.accountableId) {
      isRaciUpdate = true;
      const name = updates.accountableId ? findMemberName(updates.accountableId) : 'Niko';
      raciParts.push(`Nosilac (A): ${name}`);
    }
    if (updates.consultedIds !== undefined && JSON.stringify(updates.consultedIds) !== JSON.stringify(cardBefore.consultedIds)) {
      isRaciUpdate = true;
      const names = (updates.consultedIds || []).map(findMemberName).join(', ') || 'Niko';
      raciParts.push(`Konsultovan (C): ${names}`);
    }
    if (updates.informedIds !== undefined && JSON.stringify(updates.informedIds) !== JSON.stringify(cardBefore.informedIds)) {
      isRaciUpdate = true;
      const names = (updates.informedIds || []).map(findMemberName).join(', ') || 'Niko';
      raciParts.push(`Informisan (I): ${names}`);
    }

    db.cards[cardIndex] = {
      ...db.cards[cardIndex],
      ...updates
    };

    writeDb(db);

    if (isRaciUpdate) {
      logNotification(`Ažurirana RACI matrica za karticu "${cardBefore.title}": ${raciParts.join(', ')}`, 'raci', boardId);
    } else {
      const detail = updates.title && updates.title !== cardBefore.title ? ` u "${updates.title}"` : '';
      logNotification(`Ažurirana je kartica "${cardBefore.title}"${detail}`, 'update', boardId);
    }

    res.json(db.cards[cardIndex]);
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri ažuriranju kartice' });
  }
});

// Ruta za masovno ažuriranje pozicija kartica (drag and drop perzistencija)
app.post('/api/cards/reorder', (req, res) => {
  try {
    const { reorderedCards } = req.body; // Array of { id, columnId, position }
    if (!Array.isArray(reorderedCards)) {
      return res.status(400).json({ error: 'reorderedCards mora biti niz' });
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
    res.json({ message: 'Pozicije kartica uspešno ažurirane' });
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri reorganizaciji kartica' });
  }
});

app.delete('/api/cards/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = readDb();
    const cardToDelete = db.cards.find(c => c.id === id);
    if (cardToDelete) {
      const boardId = getBoardIdForColumn(db, cardToDelete.columnId);
      logNotification(`Kartica "${cardToDelete.title}" je obrisana`, 'delete', boardId);
    }
    db.cards = db.cards.filter(c => c.id !== id);
    db.subtasks = db.subtasks.filter(s => s.cardId !== id);
    writeDb(db);
    res.json({ message: 'Kartica uspešno obrisana' });
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri brisanju kartice' });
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
    res.status(500).json({ error: 'Greška pri čitanju podzadataka' });
  }
});

app.post('/api/subtasks', (req, res) => {
  try {
    const { cardId, title, isCompleted } = req.body;
    if (!cardId || !title) {
      return res.status(400).json({ error: 'cardId i title su obavezni' });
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
    logNotification(`Dodat je podzadatak "${newSubtask.title}" na kartici "${card?.title || ''}"`, 'create', boardId);
    res.status(201).json(newSubtask);
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri kreiranju podzadatka' });
  }
});

app.put('/api/subtasks/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { title, isCompleted } = req.body;
    const db = readDb();
    const subIndex = db.subtasks.findIndex(s => s.id === id);
    if (subIndex === -1) {
      return res.status(404).json({ error: 'Podzadatak nije pronađen' });
    }
    const subtaskBefore = db.subtasks[subIndex];
    if (title !== undefined) db.subtasks[subIndex].title = title;
    if (isCompleted !== undefined) db.subtasks[subIndex].isCompleted = isCompleted;
    writeDb(db);
    const boardId = getBoardIdForCard(db, subtaskBefore.cardId);
    const card = db.cards.find(c => c.id === subtaskBefore.cardId);
    if (isCompleted !== undefined && isCompleted !== subtaskBefore.isCompleted) {
      const statusText = isCompleted ? 'završen' : 'ponovo aktiviran';
      logNotification(`Podzadatak "${subtaskBefore.title}" na kartici "${card?.title || ''}" je označen kao ${statusText}`, 'update', boardId);
    } else {
      logNotification(`Podzadatak "${subtaskBefore.title}" na kartici "${card?.title || ''}" je ažuriran`, 'update', boardId);
    }
    res.json(db.subtasks[subIndex]);
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri ažuriranju podzadatka' });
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
      logNotification(`Obrisan je podzadatak "${subToDelete.title}" sa kartice "${card?.title || ''}"`, 'delete', boardId);
    }
    db.subtasks = db.subtasks.filter(s => s.id !== id);
    writeDb(db);
    res.json({ message: 'Podzadatak uspešno obrisan' });
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri brisanju podzadatka' });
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
    res.status(500).json({ error: 'Greška pri čitanju komentara' });
  }
});

app.post('/api/comments', (req, res) => {
  try {
    const { cardId, author, text } = req.body;
    if (!cardId || !author || !text) {
      return res.status(400).json({ error: 'cardId, author i text su obavezni' });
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
    logNotification(`Novi komentar od člana ${author} na kartici "${card?.title || ''}": "${text.length > 30 ? text.substring(0, 30) + '...' : text}"`, 'update', boardId);
    res.status(201).json(newComment);
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri dodavanju komentara' });
  }
});

app.delete('/api/comments/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = readDb();
    db.comments = db.comments.filter(c => c.id !== id);
    writeDb(db);
    res.json({ message: 'Komentar uspešno obrisan' });
  } catch (error: any) {
    res.status(500).json({ error: 'Greška pri brisanju komentara' });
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
    // Return sorted newest first
    notifs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(notifs);
  } catch (error) {
    res.status(500).json({ error: 'Greška pri čitanju obaveštenja' });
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
    res.json({ message: 'Obaveštenja obrisana' });
  } catch (error) {
    res.status(500).json({ error: 'Greška pri brisanju obaveštenja' });
  }
});

// --- BULK IMPORT ENDPOINT ---
app.post('/api/cards/import', async (req, res) => {
  try {
    const { columnId, text, useAi } = req.body;
    if (!columnId || !text) {
      return res.status(400).json({ error: 'columnId i tekst su obavezni' });
    }

    const db = readDb();
    const colCards = db.cards.filter(c => c.columnId === columnId);
    let startPos = colCards.length;
    const importedCards: Card[] = [];

    if (useAi && apiKey) {
      const systemInstruction = `Ti si stručni projektni koordinator.
Dobićeš sirovi tekst koji sadrži planove, beleške ili spisak zadataka.
Tvoj posao je da izvučeš jasne, pojedinačne zadatke (kartice) iz tog teksta.
Za svaki zadatak odredi:
1. Jasan i precizan naslov (title) na srpskom jeziku (ekavica).
2. Kratak opis (description) sa detaljima ako su navedeni u tekstu (inače ostavi prazno "").
3. Story Points (storyPoints) ako se pominje kompleksnost ili procena (inače null, mora biti 1, 2, 3, 5, 8).
4. Težinu (difficulty): 'Easy', 'Medium', 'Hard' ili null.
5. Listu tagova (tags) (niz stringova).
Vrati isključivo validan JSON objekat sa nizom "tasks".`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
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
    res.status(500).json({ error: 'Greška pri uvozu zadataka: ' + error.message });
  }
});


// ============================================================================
// API RUTE ZA PAMETNOG PM ASISTENTA (GEMINI API)
// ============================================================================

// 1. Card Breakdown: Dekompozicija zadatka na podzadatke, Story Points i težinu
app.post('/api/ai/breakdown', async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title) {
      return res.status(400).json({ error: 'Naslov zadatka je obavezan za AI dekompoziciju.' });
    }

    if (!apiKey) {
      return res.status(503).json({ error: 'Gemini API ključ nije podešen u okruženju.' });
    }

    const systemInstruction = `Ti si stručni tehnički vođa tima i agilni projektni menadžer (SmartPM).
Tvoj zadatak je da primiš naslov i opis zadatka, a zatim ga dekomponuješ (razbiješ) na optimalne, manje, logične i tehnički precizne podzadatke (checklist items) napisane na srpskom jeziku (ekavica, književni i profesionalni stil, koristeći uobičajene engleske IT termine gde je prirodno).
Takođe treba da proceniš kompleksnost zadatka u Story Points (moguće vrednosti su isključivo: 1, 2, 3, 5, 8) i odrediš težinu zadatka ('Easy', 'Medium' ili 'Hard').
Predloži i 2-3 relevantna taga (npr. 'Frontend', 'Auth', 'Database', 'API', 'Design').
Odgovori isključivo u validnom JSON formatu koji prati definisanu šemu.`;

    const prompt = `Naslov zadatka: "${title}"
Opis zadatka: "${description || 'Nema opisa.'}"`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            story_points: {
              type: Type.INTEGER,
              description: 'Procena kompleksnosti zadatka u Story Points (1, 2, 3, 5, 8)'
            },
            difficulty: {
              type: Type.STRING,
              description: "Težina zadatka: 'Easy', 'Medium' ili 'Hard'"
            },
            subtasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: 'Jasan, koncizan naslov podzadatka na srpskom jeziku' },
                  completed: { type: Type.BOOLEAN, description: 'Uvek inicijalizovati na false' }
                },
                required: ['title', 'completed']
              },
              description: 'Niz tehničkih podzadataka'
            },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Predloženi tagovi ili kategorije'
            }
          },
          required: ['story_points', 'difficulty', 'subtasks', 'tags']
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error('Nema odgovora od Gemini modela.');
    }

    const aiResponse = JSON.parse(resultText);
    res.json(aiResponse);
  } catch (error: any) {
    console.error('AI Breakdown Error:', error);
    res.status(500).json({ error: 'Greška tokom AI dekompozicije zadatka: ' + error.message });
  }
});

// 2. Board Summary: Analiza progresa cele table, uska grla i saveti
app.post('/api/ai/summary', async (req, res) => {
  try {
    const { boardName, columns, cards, subtasks } = req.body;
    if (!columns || !cards) {
      return res.status(400).json({ error: 'Podaci o tabli (kolone i kartice) su obavezni.' });
    }

    if (!apiKey) {
      return res.status(503).json({ error: 'Gemini API ključ nije podešen u okruženju.' });
    }

    const systemInstruction = `Ti si vrhunski agilni projektni menadžer i Scrum Master.
Dobićeš trenutno stanje jedne Kanban table u JSON formatu (ime table, kolone, kartice i njihove podzadatke).
Tvoj zadatak je da detaljno analiziraš stanje projekta i generišeš pametan, visoko profesionalan izveštaj o progresu na srpskom jeziku (ekavica).
Izveštaj mora sadržati:
1. Kratak rezime statusa projekta (status).
2. Identifikaciju uskih grla (bottlenecks) (npr. previše kartica u koloni "In Progress" u odnosu na druge, previše nedefinisanih zadataka, probijanje rokova, neravnomerna raspodela težina zadataka).
3. Konkretne i jasne sledeće korake (nextSteps) za optimizaciju toka posla.
4. Celokupan detaljan tekstualni izveštaj (summaryText) koji zvuči motivišuće, konstruktivno i profesionalno.
Odgovori isključivo u validnom JSON formatu koji odgovara šemi.`;

    const boardStatePrompt = {
      boardName: boardName || 'Kanban Tabla',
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

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: JSON.stringify(boardStatePrompt, null, 2),
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            status: { type: Type.STRING, description: 'Rezime statusa projekta' },
            bottlenecks: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Identifikovana uska grla u procesu'
            },
            nextSteps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Konkretni preporučeni koraci'
            },
            summaryText: { type: Type.STRING, description: 'Detaljan, motivišući tekstualni izveštaj vođe tima' }
          },
          required: ['status', 'bottlenecks', 'nextSteps', 'summaryText']
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error('Nema odgovora od Gemini modela.');
    }

    const aiResponse = JSON.parse(resultText);
    res.json(aiResponse);
  } catch (error: any) {
    console.error('AI Board Summary Error:', error);
    res.status(500).json({ error: 'Greška tokom generisanja AI izveštaja table: ' + error.message });
  }
});

// 3. Smart Tagging & Validation: Provera jasnoće opisa i predlog kategorija
app.post('/api/ai/validate', async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title) {
      return res.status(400).json({ error: 'Naslov zadatka je obavezan za evaluaciju.' });
    }

    if (!apiKey) {
      return res.status(503).json({ error: 'Gemini API ključ nije podešen u okruženju.' });
    }

    const systemInstruction = `Ti si pedantni QA inženjer i projektni administrator.
Tvoj posao je da analiziraš naslov i opis novog zadatka i proceniš da li je dovoljno jasan i detaljan za programera da odmah počne rad (isValid = true ako ima dovoljno informacija i jasan cilj, false ako je previše kratak ili dvosmislen).
Takođe, vrati konstruktivan fidbek (feedback) na srpskom jeziku (ekavica) o tome kako se opis može poboljšati (ili potvrdi da je odličan) i predloži niz relevantnih tagova (suggestedTags).
Odgovori isključivo u validnom JSON formatu koji prati definisanu šemu.`;

    const prompt = `Naslov zadatka: "${title}"
Opis zadatka: "${description || ''}"`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isValid: { type: Type.BOOLEAN, description: 'Da li je opis zadatka dovoljno detaljan i jasan' },
            feedback: { type: Type.STRING, description: 'Korisni saveti za poboljšanje opisa ili pohvala' },
            suggestedTags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Predloženi tagovi na osnovu analize'
            }
          },
          required: ['isValid', 'feedback', 'suggestedTags']
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error('Nema odgovora od Gemini modela.');
    }

    const aiResponse = JSON.parse(resultText);
    res.json(aiResponse);
  } catch (error: any) {
    console.error('AI Validation Error:', error);
    res.status(500).json({ error: 'Greška tokom AI validacije opisa: ' + error.message });
  }
});


// ============================================================================
// VITE INTEGRACIJA I POKRETANJE SERVERA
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
    console.log(`SmartPM server pokrenut na adresi http://localhost:${PORT}`);
  });
}

startServer();
