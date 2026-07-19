import fs from 'fs';
import path from 'path';
import { Board, Column, Card, Subtask, Comment, AppNotification } from '../types.js';

const DB_FILE = path.join(process.cwd(), 'src', 'server', 'db.json');

interface Schema {
  boards: Board[];
  columns: Column[];
  cards: Card[];
  subtasks: Subtask[];
  comments: Comment[];
  notifications: AppNotification[];
}

const DEFAULT_DB: Schema = {
  boards: [
    { id: 'b1', name: 'Privatno 🏠', createdAt: new Date().toISOString() },
    { id: 'b2', name: 'Posao 💼', createdAt: new Date().toISOString() },
    { id: 'b3', name: 'Projekat: Semantra 🚀', createdAt: new Date().toISOString() }
  ],
  columns: [
    // Boards columns
    { id: 'col1', boardId: 'b3', name: 'Backlog', position: 0, createdAt: new Date().toISOString() },
    { id: 'col2', boardId: 'b3', name: 'To Do', position: 1, createdAt: new Date().toISOString() },
    { id: 'col3', boardId: 'b3', name: 'In Progress', position: 2, createdAt: new Date().toISOString() },
    { id: 'col4', boardId: 'b3', name: 'Done', position: 3, createdAt: new Date().toISOString() },

    { id: 'col5', boardId: 'b2', name: 'To Do', position: 0, createdAt: new Date().toISOString() },
    { id: 'col6', boardId: 'b2', name: 'In Progress', position: 1, createdAt: new Date().toISOString() },
    { id: 'col7', boardId: 'b2', name: 'Done', position: 2, createdAt: new Date().toISOString() },

    { id: 'col8', boardId: 'b1', name: 'To Do', position: 0, createdAt: new Date().toISOString() },
    { id: 'col9', boardId: 'b1', name: 'Done', position: 1, createdAt: new Date().toISOString() }
  ],
  cards: [
    {
      id: 'card1',
      columnId: 'col1',
      title: 'Dizajnirati bazu podataka',
      description: 'Definisati SQL šeme za tabele boards, columns, cards i subtasks, sa stranim ključevima i indeksima.',
      storyPoints: 2,
      difficulty: 'Easy',
      tags: ['Baza', 'Dizajn'],
      dueDate: '2026-08-01',
      position: 0,
      createdAt: new Date().toISOString()
    },
    {
      id: 'card2',
      columnId: 'col1',
      title: 'Implementirati Google OAuth logovanje',
      description: 'Konfigurisati Google Cloud Console, preuzeti Client ID i postaviti autentifikaciju preko Google-a.',
      storyPoints: null,
      difficulty: null,
      tags: ['Auth', 'Security'],
      dueDate: '2026-08-10',
      position: 1,
      createdAt: new Date().toISOString()
    },
    {
      id: 'card3',
      columnId: 'col2',
      title: 'Izrada ruter sistema za Express API',
      description: 'Postaviti sve Express rute za upravljanje tablama, kolonama, karticama i podzadatkom (subtaskovima).',
      storyPoints: 3,
      difficulty: 'Medium',
      tags: ['Backend', 'Express'],
      dueDate: '2026-07-25',
      position: 0,
      createdAt: new Date().toISOString()
    },
    {
      id: 'card4',
      columnId: 'col3',
      title: 'Razvoj Kanban interfejsa sa Drag & Drop',
      description: 'Kreirati prelepe frontend komponente (Board, Column, Card) sa podrškom za prevlačenje kartica i promenu pozicije.',
      storyPoints: 5,
      difficulty: 'Hard',
      tags: ['Frontend', 'UI', 'Drag-and-Drop'],
      dueDate: '2026-07-22',
      position: 0,
      createdAt: new Date().toISOString()
    },
    {
      id: 'card5',
      columnId: 'col4',
      title: 'Konfiguracija projekta i Vite setup',
      description: 'Inicijalizovati Vite aplikaciju, podesiti TypeScript, i instalirati Tailwind CSS.',
      storyPoints: 1,
      difficulty: 'Easy',
      tags: ['DevOps', 'Vite'],
      dueDate: '2026-07-18',
      position: 0,
      createdAt: new Date().toISOString()
    }
  ],
  subtasks: [
    { id: 's1', cardId: 'card1', title: 'Definisati primarne i strane ključeve', isCompleted: true, createdAt: new Date().toISOString() },
    { id: 's2', cardId: 'card1', title: 'Kreirati indekse za optimizaciju pretrage', isCompleted: false, createdAt: new Date().toISOString() },
    { id: 's3', cardId: 'card3', title: 'Podesiti middleware za JSON i CORS', isCompleted: true, createdAt: new Date().toISOString() },
    { id: 's4', cardId: 'card3', title: 'Napisati rute za kartice', isCompleted: false, createdAt: new Date().toISOString() },
    { id: 's5', cardId: 'card3', title: 'Napisati rute za subtaskove', isCompleted: false, createdAt: new Date().toISOString() },
    { id: 's6', cardId: 'card4', title: 'Izgraditi Board.tsx komponentu', isCompleted: true, createdAt: new Date().toISOString() },
    { id: 's7', cardId: 'card4', title: 'Implementirati HTML5 Drag and Drop', isCompleted: false, createdAt: new Date().toISOString() },
    { id: 's8', cardId: 'card5', title: 'Podesiti tailwind.config ili index.css', isCompleted: true, createdAt: new Date().toISOString() }
  ],
  comments: [
    { id: 'c1', cardId: 'card4', author: 'Slaviša', text: 'Drag and Drop radi odlično na desktopu! Trebamo proveriti i mobilne uređaje.', createdAt: new Date().toISOString() },
    { id: 'c2', cardId: 'card1', author: 'Ana', text: 'Završila sam definisanje šema za SQLite. Sve je spremno za migracije.', createdAt: new Date().toISOString() }
  ],
  notifications: []
};

function ensureDbFile() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2), 'utf-8');
  }
}

export function readDb(): Schema {
  ensureDbFile();
  try {
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(data);
    if (!parsed.comments) {
      parsed.comments = [];
    }
    if (!parsed.notifications) {
      parsed.notifications = [];
    }
    return parsed;
  } catch (err) {
    console.error('Error reading DB:', err);
    return DEFAULT_DB;
  }
}

export function writeDb(data: Schema) {
  ensureDbFile();
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing DB:', err);
  }
}
