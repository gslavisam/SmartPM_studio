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

export interface Project {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}

export interface Board {
  id: string;
  projectId?: string;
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
  linkedSpecIds?: string[];
  phaseId?: string | null;
  stream?: string | null;
  // Explicit Enterprise PM & Kanban attributes
  taskId?: string | null;
  epic?: string | null;
  sprint?: string | null;
  priority?: 'P0' | 'P1' | 'P2' | 'P3' | string | null;
  initiative?: string | null;
  dod?: string | null;
  dependencyNote?: string | null;
}

export interface SpecVersion {
  version: string;
  updatedAt: string;
  author: string;
  changelog: string;
  overviewSummary?: string;
}

export interface SpecScenario {
  id: string;
  title: string;
  feature: string;
  given: string;
  when: string;
  then: string;
  status: 'Passed' | 'Failed' | 'In Progress' | 'Pending';
}

export interface SpecDocument {
  id: string;
  projectId: string;
  boardId?: string;
  title: string;
  code: string; // e.g. SPEC-01, SPEC-AUTH
  category: 'Functional' | 'Technical' | 'Architecture' | 'API' | 'Security';
  status: 'Nacrt' | 'U pregledu' | 'Odobreno' | 'U implementaciji' | 'Zastarelo';
  currentVersion: string;
  versions: SpecVersion[];
  overview: string;
  technicalDetails: string;
  scenarios: SpecScenario[];
  linkedCardIds: string[];
  author: string;
  createdAt: string;
  updatedAt: string;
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

// PMO AI UC Types
export interface PmoExtractedTask {
  id?: string;
  title: string;
  description: string;
  priority: 'High' | 'Medium' | 'Low';
  assigneeName?: string;
  storyPoints: number;
  suggestedColumn: string; // 'Backlog' | 'To Do' | 'In Progress' | 'Done'
  subtasks: string[];
}

export interface PmoMeetingMinutesResult {
  summary: string;
  decisions: string[];
  keyTopics: string[];
  actionItems: PmoExtractedTask[];
  isFallback?: boolean;
}

export interface PmoPlanPhase {
  phaseName: string;
  durationWeeks: number;
  stream: string;
  deliverables: string[];
  tasks: {
    title: string;
    description: string;
    storyPoints: number;
    priority: 'High' | 'Medium' | 'Low';
  }[];
}

export interface PmoProjectPlanResult {
  projectName: string;
  execSummary: string;
  totalEstimatedWeeks: number;
  phases: PmoPlanPhase[];
  isFallback?: boolean;
}

export interface PmoRequirementItem {
  id: string; // e.g. FR-01, NFR-01
  title: string;
  description: string;
  type: 'Functional' | 'Non-Functional' | 'Constraint' | 'Security';
  priority: 'Must Have' | 'Should Have' | 'Could Have' | 'Nice to Have';
  acceptanceCriteria: string[];
}

export interface PmoSorResult {
  documentTitle: string;
  version: string;
  businessContext: string;
  scopeOverview: string;
  requirements: PmoRequirementItem[];
  suggestedSpecCode: string;
  isFallback?: boolean;
}

export interface PmoStatusReportResult {
  reportDate: string;
  executiveSummary: string;
  healthStatus: 'On Track' | 'At Risk' | 'Delayed' | 'Critical';
  velocityMetrics: {
    totalCards: number;
    completedCards: number;
    completionPercentage: number;
    totalPoints: number;
    completedPoints: number;
  };
  keyAchievements: string[];
  activeRisksAndBlockers: {
    risk: string;
    impact: 'High' | 'Medium' | 'Low';
    mitigation: string;
  }[];
  nextSprintOutlook: string[];
  isFallback?: boolean;
}

export interface PmoCompiledDocResult {
  documentTitle: string;
  compiledAt: string;
  markdownContent: string;
  sectionsCount: number;
  isFallback?: boolean;
}

// Responses from Gemini API
export interface AIExplanation {
  story_points: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  subtasks: { title: string; completed: boolean }[];
  tags?: string[];
  isFallback?: boolean;
  notice?: string;
}

export interface AIEvaluation {
  isValid: boolean;
  feedback: string;
  suggestedTags: string[];
  isFallback?: boolean;
  notice?: string;
}

export interface AIReport {
  status: string;
  bottlenecks: string[];
  nextSteps: string[];
  summaryText: string;
  isFallback?: boolean;
  notice?: string;
}
