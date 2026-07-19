export interface TeamMember {
  id: string;
  name: string;
  role: string;
  initials: string;
  color: string;
}

export interface ProjectPhase {
  id: string;
  name: string;
  shortName: string;
  status: 'completed' | 'active' | 'planned';
  timeline: string;
  progress: number;
  description: string;
  milestones: { name: string; done: boolean }[];
  streamsInvolved: string[];
}

export interface Board {
  id: string;
  name: string;
  createdAt: string;
  sponsor?: string;
  budget?: string;
  description?: string;
  phases?: ProjectPhase[];
  members?: TeamMember[];
}

export interface Column {
  id: string;
  boardId: string;
  name: string;
  position: number;
  createdAt: string;
}

export interface Card {
  id: string;
  columnId: string;
  title: string;
  description: string;
  storyPoints: number | null;
  difficulty: 'Easy' | 'Medium' | 'Hard' | null;
  tags: string[];
  dueDate: string | null;
  position: number;
  createdAt: string;
  progress?: number;
  responsibleId?: string | null;
  accountableId?: string | null;
  consultedIds?: string[];
  informedIds?: string[];
}

export interface AppNotification {
  id: string;
  message: string;
  createdAt: string;
  type: 'create' | 'update' | 'delete' | 'raci';
  boardId?: string;
  read?: boolean;
}

export interface Subtask {
  id: string;
  cardId: string;
  title: string;
  isCompleted: boolean;
  createdAt: string;
}

export interface Comment {
  id: string;
  cardId: string;
  author: string;
  text: string;
  createdAt: string;
}

// Responses from Gemini API
export interface AIExplanation {
  story_points: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  subtasks: { title: string; completed: boolean }[];
  tags?: string[];
}

export interface AIEvaluation {
  isValid: boolean;
  feedback: string;
  suggestedTags: string[];
}

export interface AIReport {
  status: string;
  bottlenecks: string[];
  nextSteps: string[];
  summaryText: string;
}
