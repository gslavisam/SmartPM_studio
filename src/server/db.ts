import fs from 'fs';
import path from 'path';
import { Project, Board, Column, Card, Subtask, Comment, AppNotification, TeamMember, SpecDocument, P3Workspace } from '../types.js';
import { createInitialP3Workspace } from '../data/p3Methodology.js';

const DB_FILE = path.join(process.cwd(), 'src', 'server', 'db.json');

export const DEFAULT_SPECS: SpecDocument[] = [
  {
    id: 'spec_1',
    projectId: 'p1',
    boardId: 'b3',
    title: 'Specification Management Module (SpecDev)',
    code: 'SPEC-01',
    category: 'Architecture',
    status: 'Approved',
    currentVersion: 'v1.1.0',
    versions: [
      {
        version: 'v1.0.0',
        updatedAt: '2026-07-20T10:00:00.000Z',
        author: 'Marko P.',
        changelog: 'Initial definition of SpecDev architecture and database schema.',
        overviewSummary: 'Defined three-part modules for functional specs, Gherkin, and cards.'
      },
      {
        version: 'v1.1.0',
        updatedAt: '2026-07-25T14:30:00.000Z',
        author: 'Slaviša G.',
        changelog: 'Added Gemini AI integration for spec synchronization with Kanban cards.',
        overviewSummary: 'Support for two-way card generation and automated acceptance criteria verification.'
      }
    ],
    overview: 'System for managing technical and functional specifications within projects. Enables document versioning, definition of acceptance test scenarios (Given-When-Then), and bi-directional linking with Kanban cards.',
    technicalDetails: 'REST API endpoints at `/api/specs`, three-part tabbed React interface (Specification, Gherkin Tests, Linked Cards), Gemini AI algorithm for automated code and card compliance verification against acceptance criteria.',
    scenarios: [
      {
        id: 'sc_1',
        title: 'Versioning and Spec History Review',
        feature: 'Document Versioning',
        given: 'User opens the SpecDev module for a project',
        when: 'Selects a previous version (e.g. v1.0.0) from the dropdown',
        then: 'Display change log, history, and saved summary without overwriting current version.',
        status: 'Passed'
      },
      {
        id: 'sc_2',
        title: 'Automatic Card Generation from Spec',
        feature: 'AI Sync with Board',
        given: 'Approved or active specification in "Odobreno" status',
        when: 'User clicks "AI Generate Cards from Specification"',
        then: 'Gemini AI analyzes technical details, creates 3-5 defined cards on the target board, and links their IDs in linkedCardIds.',
        status: 'In Progress'
      }
    ],
    linkedCardIds: ['card1', 'card3'],
    author: 'Marko P.',
    createdAt: '2026-07-20T10:00:00.000Z',
    updatedAt: '2026-07-25T14:30:00.000Z'
  },
  {
    id: 'spec_2',
    projectId: 'p1',
    boardId: 'b6',
    title: 'RACI Matrix & Multiselect Dropdown',
    code: 'SPEC-02',
    category: 'Functional',
    status: 'In Progress',
    currentVersion: 'v1.0.0',
    versions: [
      {
        version: 'v1.0.0',
        updatedAt: '2026-07-28T09:00:00.000Z',
        author: 'Ana S.',
        changelog: 'Initial functional specification for RACI multiselect components.',
        overviewSummary: 'Support for selecting multiple consulted (C) and informed (I) team members.'
      }
    ],
    overview: 'Functional specification for assigning team responsibilities using the RACI model (Responsible, Accountable, Consulted, Informed) with multi-select dropdown support for team members, badges, and quick actions.',
    technicalDetails: 'Implementation of RaciMultiSelectDropdown component in CardModal.tsx. Multi-member selection support for Consulted (C) and Informed (I) roles, persisting string array IDs, and backend sync.',
    scenarios: [
      {
        id: 'sc_3',
        title: 'Multi-select for Consulted Team Members',
        feature: 'RACI Multiselect UI',
        given: 'User opens the card detail modal',
        when: 'Opens the dropdown for C (Consulted) and selects multiple team members',
        then: 'Display all selected members as badges and update consultedIds array in DB.',
        status: 'Passed'
      }
    ],
    linkedCardIds: ['card_r1', 'card_r4'],
    author: 'Ana S.',
    createdAt: '2026-07-28T09:00:00.000Z',
    updatedAt: '2026-07-28T09:00:00.000Z'
  }
];

export const DEFAULT_TEAM_MEMBERS: TeamMember[] = [
  { id: 'm1', name: 'Slaviša G.', role: 'Project Manager', p3Role: 'Project Manager', organizationType: 'Internal', initials: 'SG', color: 'bg-indigo-600' },
  { id: 'm2', name: 'Milica K.', role: 'Backend Developer', p3Role: 'Team Leader', organizationType: 'Internal', initials: 'MK', color: 'bg-emerald-500' },
  { id: 'm3', name: 'Ana S.', role: 'UI/UX Designer', p3Role: 'Team Leader', organizationType: 'Internal', initials: 'AS', color: 'bg-amber-500' },
  { id: 'm4', name: 'Marko P.', role: 'Tech Lead / Sponsor', p3Role: 'Sponsor', organizationType: 'Internal', initials: 'MP', color: 'bg-blue-600' },
  { id: 'm5', name: 'Jelena N.', role: 'QA Engineer', p3Role: 'Team Member', organizationType: 'Internal', initials: 'JN', color: 'bg-rose-500' },
  { id: 'm6', name: 'Nikola I.', role: 'DevOps Engineer', p3Role: 'Supplier PM', organizationType: 'Supplier', initials: 'NI', color: 'bg-purple-600' }
];

interface Schema {
  projects: Project[];
  boards: Board[];
  columns: Column[];
  cards: Card[];
  subtasks: Subtask[];
  comments: Comment[];
  notifications: AppNotification[];
  specs?: SpecDocument[];
  p3Workspaces?: Record<string, P3Workspace>;
}

export const DEFAULT_PROJECTS: Project[] = [
  { id: 'p1', name: '🚀 Project: Semantra', description: 'Main development project with Sprint, Backlog, Bug Tracking, and RACI boards', createdAt: new Date().toISOString() },
  { id: 'p2', name: '💼 Business Operations', description: 'Operational business tasks and client projects', createdAt: new Date().toISOString() },
  { id: 'p3', name: '🏠 Personal Tasks', description: 'Personal goals, household chores, and personal plans', createdAt: new Date().toISOString() }
];

const SPECIALIZED_BOARDS: Board[] = [
  { id: 'b3', projectId: 'p1', name: '📋 Sprint & Tasks', createdAt: new Date().toISOString(), members: DEFAULT_TEAM_MEMBERS },
  { id: 'b4', projectId: 'p1', name: '💡 Backlog & Ideas', createdAt: new Date().toISOString(), members: DEFAULT_TEAM_MEMBERS },
  { id: 'b5', projectId: 'p1', name: '🐛 Bug Tracking', createdAt: new Date().toISOString(), members: DEFAULT_TEAM_MEMBERS },
  { id: 'b6', projectId: 'p1', name: '👥 RACI & Organization', createdAt: new Date().toISOString(), members: DEFAULT_TEAM_MEMBERS }
];

const SPECIALIZED_COLUMNS: Column[] = [
  // Board b3 (Sprint)
  { id: 'col1', boardId: 'b3', name: 'Backlog', position: 0, createdAt: new Date().toISOString() },
  { id: 'col2', boardId: 'b3', name: 'To Do', position: 1, createdAt: new Date().toISOString() },
  { id: 'col3', boardId: 'b3', name: 'In Progress', position: 2, createdAt: new Date().toISOString() },
  { id: 'col4', boardId: 'b3', name: 'Done', position: 3, createdAt: new Date().toISOString() },

  // Board b4 (Backlog & Ideas)
  { id: 'col_b1', boardId: 'b4', name: '💡 Raw Ideas', position: 0, createdAt: new Date().toISOString() },
  { id: 'col_b2', boardId: 'b4', name: '🔍 Analysis & Triage', position: 1, createdAt: new Date().toISOString() },
  { id: 'col_b3', boardId: 'b4', name: '📌 Approved Requirements', position: 2, createdAt: new Date().toISOString() },
  { id: 'col_b4', boardId: 'b4', name: '🚀 Ready for Sprint', position: 3, createdAt: new Date().toISOString() },

  // Board b5 (Bug Tracking)
  { id: 'col_g1', boardId: 'b5', name: '🚨 Reported Bugs', position: 0, createdAt: new Date().toISOString() },
  { id: 'col_g2', boardId: 'b5', name: '🔬 Diagnostics', position: 1, createdAt: new Date().toISOString() },
  { id: 'col_g3', boardId: 'b5', name: '🛠️ In Progress (Fix)', position: 2, createdAt: new Date().toISOString() },
  { id: 'col_g4', boardId: 'b5', name: '✅ QA Verification', position: 3, createdAt: new Date().toISOString() },
  { id: 'col_g5', boardId: 'b5', name: '🎉 Resolved', position: 4, createdAt: new Date().toISOString() },

  // Board b6 (RACI & Organization)
  { id: 'col_r1', boardId: 'b6', name: '👤 R - Responsible (Executors)', position: 0, createdAt: new Date().toISOString() },
  { id: 'col_r2', boardId: 'b6', name: '👑 A - Accountable (Owners)', position: 1, createdAt: new Date().toISOString() },
  { id: 'col_r3', boardId: 'b6', name: '💬 C - Consulted', position: 2, createdAt: new Date().toISOString() },
  { id: 'col_r4', boardId: 'b6', name: '📢 I - Informed', position: 3, createdAt: new Date().toISOString() },

  // Business and Personal
  { id: 'col5', boardId: 'b2', name: 'To Do', position: 0, createdAt: new Date().toISOString() },
  { id: 'col6', boardId: 'b2', name: 'In Progress', position: 1, createdAt: new Date().toISOString() },
  { id: 'col7', boardId: 'b2', name: 'Done', position: 2, createdAt: new Date().toISOString() },
  { id: 'col_p_blocked', boardId: 'b1', name: '🚫 Blocked', position: 0, createdAt: new Date().toISOString() },
  { id: 'col8', boardId: 'b1', name: '📋 Backlog & To Do', position: 1, createdAt: new Date().toISOString() },
  { id: 'col_p_inprog', boardId: 'b1', name: '⚡ In Progress', position: 2, createdAt: new Date().toISOString() },
  { id: 'col9', boardId: 'b1', name: '✅ Done', position: 3, createdAt: new Date().toISOString() }
];

const SPECIALIZED_CARDS: Card[] = [
  // b3 Sprint Cards
  {
    id: 'card1', columnId: 'col1', title: 'Design database schema',
    description: 'Define SQL schemas for boards, columns, cards, and subtasks tables with foreign keys and indexes.',
    storyPoints: 2, difficulty: 'Easy', tags: ['Database', 'Design'], dueDate: '2026-08-01', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm2', accountableId: 'm4', phaseId: 'p1', stream: 'Backend'
  },
  {
    id: 'card2', columnId: 'col1', title: 'Implement Google OAuth login',
    description: 'Configure Google Cloud Console, obtain Client ID, and setup Google authentication.',
    storyPoints: 4, difficulty: 'Medium', tags: ['Auth', 'Security'], dueDate: '2026-08-10', position: 1, createdAt: new Date().toISOString(),
    responsibleId: 'm4', accountableId: 'm1', phaseId: 'p2', stream: 'Backend'
  },
  {
    id: 'card3', columnId: 'col2', title: 'Build router system for Express API',
    description: 'Set up all Express routes for managing boards, columns, cards, and subtasks.',
    storyPoints: 3, difficulty: 'Medium', tags: ['Backend', 'Express'], dueDate: '2026-07-25', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm2', accountableId: 'm4', phaseId: 'p2', stream: 'Backend'
  },
  {
    id: 'card4', columnId: 'col3', title: 'Develop Kanban interface with Drag & Drop',
    description: 'Create frontend components (Board, Column, Card) supporting card drag-and-drop reordering.',
    storyPoints: 5, difficulty: 'Hard', tags: ['Frontend', 'UI', 'Drag-and-Drop'], dueDate: '2026-07-22', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm1', accountableId: 'm3', phaseId: 'p2', stream: 'Frontend'
  },
  {
    id: 'card5', columnId: 'col4', title: 'Project configuration and Vite setup',
    description: 'Initialize Vite app, configure TypeScript, and install Tailwind CSS.',
    storyPoints: 1, difficulty: 'Easy', tags: ['DevOps', 'Vite'], dueDate: '2026-07-18', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm6', accountableId: 'm1', phaseId: 'p1', stream: 'DevOps'
  },

  // b4 Backlog & Ideas Cards
  {
    id: 'card_b1', columnId: 'col_b1', title: 'AI Assistant for automatic RACI report generation',
    description: 'Research Gemini AI model application for RACI matrix coverage analysis and proactive alerts.',
    storyPoints: 5, difficulty: 'Hard', tags: ['AI', 'Automation', 'RACI'], dueDate: '2026-09-01', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm1', accountableId: 'm4'
  },
  {
    id: 'card_b2', columnId: 'col_b2', title: 'Slack & Teams Notifications',
    description: 'Automated channel notifications on card status change or new assignee assignment.',
    storyPoints: 3, difficulty: 'Medium', tags: ['Integration', 'Notifications'], dueDate: '2026-08-20', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm6', accountableId: 'm1'
  },
  {
    id: 'card_b3', columnId: 'col_b3', title: 'Mobile PWA version with offline support',
    description: 'Optimize drag-and-drop and touch gestures for mobile devices and tablets.',
    storyPoints: 8, difficulty: 'Hard', tags: ['Mobile', 'PWA', 'UI/UX'], dueDate: '2026-08-15', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm3', accountableId: 'm1'
  },
  {
    id: 'card_b4', columnId: 'col_b4', title: 'Report export in PDF and Excel formats',
    description: 'Generate PDF report with team workload chart and tabular RACI matrix.',
    storyPoints: 3, difficulty: 'Easy', tags: ['Export', 'Reports'], dueDate: '2026-08-05', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm2', accountableId: 'm4'
  },

  // b5 Bug Tracking Cards
  {
    id: 'card_g1', columnId: 'col_g1', title: '[BUG-101] Drag & Drop bounces on touchscreens',
    description: 'Dragging a card on a touchscreen causes unintended page scrolling.',
    storyPoints: 3, difficulty: 'Hard', tags: ['UI', 'Mobile', 'Critical'], dueDate: '2026-07-28', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm3', accountableId: 'm4', consultedIds: ['m5']
  },
  {
    id: 'card_g2', columnId: 'col_g2', title: '[BUG-102] Sponsor in header does not update dynamically',
    description: 'Modifying the sponsor in the modal requires a full page reload to reflect in the header.',
    storyPoints: 1, difficulty: 'Easy', tags: ['Frontend', 'Low'], dueDate: '2026-07-29', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm2', accountableId: 'm1'
  },
  {
    id: 'card_g3', columnId: 'col_g3', title: '[BUG-103] Filter by team members resets after modal close',
    description: 'After closing the card detail modal, search and selected RACI filters reset.',
    storyPoints: 2, difficulty: 'Medium', tags: ['State', 'High'], dueDate: '2026-07-26', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm2', accountableId: 'm4'
  },
  {
    id: 'card_g4', columnId: 'col_g4', title: '[BUG-104] Slow AI report generation under load',
    description: 'Optimize Gemini API response time and add a visual loading indicator.',
    storyPoints: 5, difficulty: 'Hard', tags: ['AI', 'Performance'], dueDate: '2026-07-30', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm4', accountableId: 'm1', consultedIds: ['m6']
  },
  {
    id: 'card_g5', columnId: 'col_g5', title: '[BUG-100] Full interface reload on modal close',
    description: 'Resolved: Replaced full board refresh with silent background refresh without loading indicators.',
    storyPoints: 2, difficulty: 'Easy', tags: ['Fix', 'UX'], dueDate: '2026-07-24', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm1', accountableId: 'm4'
  },

  // b6 RACI Cards
  {
    id: 'card_r1', columnId: 'col_r1', title: 'Database Design & Architecture',
    description: 'Defining schemas, tables, and relationships in the database for all app modules.',
    storyPoints: 5, difficulty: 'Hard', tags: ['Database', 'Architecture'], dueDate: '2026-08-01', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm2', accountableId: 'm4', consultedIds: ['m1'], informedIds: ['m5', 'm6']
  },
  {
    id: 'card_r2', columnId: 'col_r2', title: 'UX/UI Interface & Design System',
    description: 'Creating Tailwind components, color palette, and typography for brand identity.',
    storyPoints: 3, difficulty: 'Medium', tags: ['UI/UX', 'Design'], dueDate: '2026-08-05', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm3', accountableId: 'm1', consultedIds: ['m5'], informedIds: ['m2', 'm4']
  },
  {
    id: 'card_r3', columnId: 'col_r3', title: 'CI/CD Pipeline and Cloud Run Deployment',
    description: 'Setting up automated build and deployment pipelines for Cloud Run infrastructure.',
    storyPoints: 5, difficulty: 'Hard', tags: ['DevOps', 'Cloud'], dueDate: '2026-08-10', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm6', accountableId: 'm4', consultedIds: ['m2'], informedIds: ['m1']
  },
  {
    id: 'card_r4', columnId: 'col_r4', title: 'User Documentation & Team Training',
    description: 'Preparing user guides for RACI matrix usage and sprint organization.',
    storyPoints: 2, difficulty: 'Easy', tags: ['Docs', 'Training'], dueDate: '2026-08-12', position: 0, createdAt: new Date().toISOString(),
    responsibleId: 'm5', accountableId: 'm1', consultedIds: ['m3'], informedIds: ['m1', 'm2', 'm3', 'm4', 'm5', 'm6']
  }
];

const DEFAULT_DB: Schema = {
  projects: DEFAULT_PROJECTS,
  boards: [
    { id: 'b1', projectId: 'p3', name: 'Personal 🏠', createdAt: new Date().toISOString(), members: DEFAULT_TEAM_MEMBERS },
    { id: 'b2', projectId: 'p2', name: 'Work 💼', createdAt: new Date().toISOString(), members: DEFAULT_TEAM_MEMBERS },
    ...SPECIALIZED_BOARDS
  ],
  columns: SPECIALIZED_COLUMNS,
  cards: SPECIALIZED_CARDS,
  subtasks: [
    { id: 's1', cardId: 'card1', title: 'Define primary and foreign keys', isCompleted: true, createdAt: new Date().toISOString() },
    { id: 's2', cardId: 'card1', title: 'Create indexes for search optimization', isCompleted: false, createdAt: new Date().toISOString() },
    { id: 's3', cardId: 'card3', title: 'Configure JSON and CORS middleware', isCompleted: true, createdAt: new Date().toISOString() },
    { id: 's4', cardId: 'card3', title: 'Write card routes', isCompleted: false, createdAt: new Date().toISOString() },
    { id: 's5', cardId: 'card3', title: 'Write subtask routes', isCompleted: false, createdAt: new Date().toISOString() },
    { id: 's6', cardId: 'card4', title: 'Build Board.tsx component', isCompleted: true, createdAt: new Date().toISOString() },
    { id: 's7', cardId: 'card4', title: 'Implement HTML5 Drag and Drop', isCompleted: false, createdAt: new Date().toISOString() },
    { id: 's8', cardId: 'card5', title: 'Configure tailwind.config or index.css', isCompleted: true, createdAt: new Date().toISOString() }
  ],
  comments: [
    { id: 'c1', cardId: 'card4', author: 'Slaviša', text: 'Drag and Drop works great on desktop! Need to test mobile devices as well.', createdAt: new Date().toISOString() },
    { id: 'c2', cardId: 'card1', author: 'Ana', text: 'Finished defining schema for SQLite. Everything is ready for migrations.', createdAt: new Date().toISOString() }
  ],
  notifications: [],
  specs: DEFAULT_SPECS,
  p3Workspaces: {
    p1: createInitialP3Workspace('p1', 'Project: Semantra'),
    p2: createInitialP3Workspace('p2', 'Business Operations'),
    p3: createInitialP3Workspace('p3', 'Personal Tasks')
  }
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
    let modified = false;

    if (!parsed.comments) {
      parsed.comments = [];
    }
    if (!parsed.notifications) {
      parsed.notifications = [];
    }
    if (!parsed.specs || !Array.isArray(parsed.specs) || parsed.specs.length === 0) {
      parsed.specs = DEFAULT_SPECS;
      modified = true;
    } else {
      DEFAULT_SPECS.forEach(defSpec => {
        if (!parsed.specs.some((s: SpecDocument) => s.id === defSpec.id)) {
          parsed.specs.push(defSpec);
          modified = true;
        }
      });
    }

    // Auto-seed projects if missing or empty
    if (!parsed.projects || !Array.isArray(parsed.projects) || parsed.projects.length === 0) {
      parsed.projects = DEFAULT_PROJECTS;
      modified = true;
    } else {
      DEFAULT_PROJECTS.forEach(defProj => {
        if (!parsed.projects.some((p: Project) => p.id === defProj.id)) {
          parsed.projects.push(defProj);
          modified = true;
        }
      });
    }

    // Auto-seed specialized boards if missing
    SPECIALIZED_BOARDS.forEach(specBoard => {
      const existing = parsed.boards.find((b: Board) => b.id === specBoard.id);
      if (!existing) {
        parsed.boards.push(specBoard);
        modified = true;
      } else if (!existing.projectId) {
        existing.projectId = specBoard.projectId;
        modified = true;
      }
    });

    // Ensure all boards have a projectId assigned
    if (parsed.boards && Array.isArray(parsed.boards)) {
      parsed.boards.forEach((b: Board) => {
        if (!b.projectId) {
          if (b.id === 'b1') b.projectId = 'p3';
          else if (b.id === 'b2') b.projectId = 'p2';
          else b.projectId = 'p1';
          modified = true;
        }
        if (!b.members || !Array.isArray(b.members) || b.members.length === 0) {
          b.members = DEFAULT_TEAM_MEMBERS;
          modified = true;
        }
      });
    }

    SPECIALIZED_COLUMNS.forEach(specCol => {
      if (!parsed.columns.some((c: Column) => c.id === specCol.id)) {
        parsed.columns.push(specCol);
        modified = true;
      }
    });

    SPECIALIZED_CARDS.forEach(specCard => {
      if (!parsed.cards.some((c: Card) => c.id === specCard.id)) {
        parsed.cards.push(specCard);
        modified = true;
      }
    });

    // Populate explicit PM/Agile attributes on existing cards if missing
    if (parsed.cards && Array.isArray(parsed.cards)) {
      parsed.cards.forEach((card: Card) => {
        let cardModified = false;

        // 1. Task ID
        if (!card.taskId) {
          const idMatch = card.title?.match(/\[([A-Z0-9_\-]+)\]/);
          if (idMatch) {
            card.taskId = idMatch[1];
            cardModified = true;
          } else {
            const tagId = card.tags?.find(t => /^[A-Z]{2,6}-\d{3,4}$/.test(t));
            if (tagId) {
              card.taskId = tagId;
              cardModified = true;
            }
          }
        }

        // 2. Sprint
        if (!card.sprint) {
          const sprintTag = card.tags?.find(t => /^W\d{2}$/i.test(t) || /^(DEC|JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV)/i.test(t));
          if (sprintTag) {
            card.sprint = sprintTag.toUpperCase();
            cardModified = true;
          } else {
            const descSprintMatch = card.description?.match(/\*\*Sprint:\*\*\s*([A-Za-z0-9–\s]+)/);
            if (descSprintMatch) {
              card.sprint = descSprintMatch[1].split(' ')[0].trim().toUpperCase();
              cardModified = true;
            }
          }
        }

        // 3. Epic
        if (!card.epic) {
          const epicDescMatch = card.description?.match(/\*\*Epic:\*\*\s*([A-Za-z0-9_\-]+)/);
          if (epicDescMatch) {
            card.epic = epicDescMatch[1].trim().toUpperCase();
            cardModified = true;
          } else {
            const knownEpics = ['GOV', 'PROD', 'TECH', 'BUS', 'FUND', 'OPS', 'SEC', 'COMM', 'LEGAL', 'CUSTOMER', 'MEASURE', 'SALES', 'FIN', 'GATE'];
            const foundEpic = card.tags?.find(t => knownEpics.includes(t.toUpperCase()));
            if (foundEpic) {
              card.epic = foundEpic.toUpperCase();
              cardModified = true;
            }
          }
        }

        // 4. Priority
        if (!card.priority) {
          const prioTag = card.tags?.find(t => /^P[0-3]$/i.test(t));
          if (prioTag) {
            card.priority = prioTag.toUpperCase();
            cardModified = true;
          } else {
            const descPrioMatch = card.description?.match(/\*\*Priority:\*\*\s*(P[0-3])/i);
            if (descPrioMatch) {
              card.priority = descPrioMatch[1].toUpperCase();
              cardModified = true;
            } else if (card.difficulty === 'Hard') {
              card.priority = 'P0';
              cardModified = true;
            } else if (card.difficulty === 'Medium') {
              card.priority = 'P1';
              cardModified = true;
            }
          }
        }

        // 5. Initiative
        if (!card.initiative) {
          const initMatch = card.description?.match(/\*\*Initiative:\*\*\s*([^\n|]+)/);
          if (initMatch) {
            card.initiative = initMatch[1].trim();
            cardModified = true;
          }
        }

        // 6. DoD
        if (!card.dod) {
          const dodMatch = card.description?.match(/\*\*Definition of Done:\*\*\s*([^\n|]+)/);
          if (dodMatch) {
            card.dod = dodMatch[1].trim();
            cardModified = true;
          }
        }

        // 7. Dependency / Note
        if (!card.dependencyNote) {
          const noteMatch = card.description?.match(/\*\*Dependency \/ Note:\*\*\s*([^\n]+)/);
          if (noteMatch) {
            card.dependencyNote = noteMatch[1].trim();
            cardModified = true;
          }
        }

        if (cardModified) {
          modified = true;
        }
      });
    }

    if (!parsed.p3Workspaces || typeof parsed.p3Workspaces !== 'object') {
      parsed.p3Workspaces = {};
      modified = true;
    }

    if (parsed.projects && Array.isArray(parsed.projects)) {
      parsed.projects.forEach((p: Project) => {
        if (!parsed.p3Workspaces[p.id]) {
          parsed.p3Workspaces[p.id] = createInitialP3Workspace(p.id, p.name);
          modified = true;
        }
      });
    }

    if (modified) {
      writeDb(parsed);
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

export function resetToDefault(): Schema {
  const freshDb: Schema = {
    projects: DEFAULT_PROJECTS,
    boards: [
      { id: 'b1', projectId: 'p3', name: 'Personal 🏠', createdAt: new Date().toISOString(), members: DEFAULT_TEAM_MEMBERS },
      { id: 'b2', projectId: 'p2', name: 'Work 💼', createdAt: new Date().toISOString(), members: DEFAULT_TEAM_MEMBERS },
      ...SPECIALIZED_BOARDS
    ],
    columns: SPECIALIZED_COLUMNS,
    cards: SPECIALIZED_CARDS,
    subtasks: [
      { id: 's1', cardId: 'card1', title: 'Define primary and foreign keys', isCompleted: true, createdAt: new Date().toISOString() },
      { id: 's2', cardId: 'card1', title: 'Create indexes for search optimization', isCompleted: false, createdAt: new Date().toISOString() },
      { id: 's3', cardId: 'card3', title: 'Configure JSON and CORS middleware', isCompleted: true, createdAt: new Date().toISOString() },
      { id: 's4', cardId: 'card3', title: 'Write card routes', isCompleted: false, createdAt: new Date().toISOString() },
      { id: 's5', cardId: 'card3', title: 'Write subtask routes', isCompleted: false, createdAt: new Date().toISOString() },
      { id: 's6', cardId: 'card4', title: 'Build Board.tsx component', isCompleted: true, createdAt: new Date().toISOString() },
      { id: 's7', cardId: 'card4', title: 'Implement HTML5 Drag and Drop', isCompleted: false, createdAt: new Date().toISOString() },
      { id: 's8', cardId: 'card5', title: 'Configure tailwind.config or index.css', isCompleted: true, createdAt: new Date().toISOString() }
    ],
    comments: [
      { id: 'c1', cardId: 'card4', author: 'Slaviša', text: 'Drag and Drop works great on desktop! Need to test mobile devices as well.', createdAt: new Date().toISOString() },
      { id: 'c2', cardId: 'card1', author: 'Ana', text: 'Finished defining schema for SQLite. Everything is ready for migrations.', createdAt: new Date().toISOString() }
    ],
    notifications: [],
    specs: DEFAULT_SPECS,
    p3Workspaces: {
      p1: createInitialP3Workspace('p1', 'Project: Semantra'),
      p2: createInitialP3Workspace('p2', 'Business Operations'),
      p3: createInitialP3Workspace('p3', 'Personal Tasks')
    }
  };
  writeDb(freshDb);
  return freshDb;
}

