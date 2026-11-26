export type P3Role = 'Sponsor' | 'Project Manager' | 'Team Leader' | 'Supplier PM' | 'Team Member';
export type P3OrganizationType = 'Internal' | 'Customer' | 'Supplier';
export type P3Perspective = 'All' | 'Sponsor' | 'PM' | 'Team Lead' | 'Custodian';

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  p3Role?: P3Role;
  organizationType?: P3OrganizationType;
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
  // P3.express Deliverable linking & D02 preliminary acceptance
  deliverableId?: string | null;
  acceptanceStatus?: 'pending' | 'preliminary_approved' | 'final_approved' | null;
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
  code: string;
  category: 'Functional' | 'Technical' | 'Architecture' | 'API' | 'Security';
  status: 'Draft' | 'In Review' | 'Approved' | 'In Progress' | 'Deprecated';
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

// ============================================================================
// P3.EXPRESS METHODOLOGY TYPES
// ============================================================================

export type P3ActivityGroup = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
export type P3ActivityStatus = 'pending' | 'in_progress' | 'completed' | 'skipped';
export type P3DocumentKey = 'description' | 'deliverables' | 'followup' | 'health';

export interface P3ActivityState {
  code: string;
  status: P3ActivityStatus;
  notes?: string;
  checklistDone?: number[];
  gateDecision?: 'pending' | 'go' | 'no_go';
  gateReason?: string;
  updatedAt?: string;
}

export interface P3Stakeholder {
  id: string;
  name: string;
  role: string;
  organization: string;
  influence: 'High' | 'Medium' | 'Low';
  preferredReportFormat: string;
}

export interface P3ProjectDescription {
  purposeAndBenefits: string;
  expectedCost: string;
  expectedDuration: string;
  requirementsAndQuality: string;
  inScope: string;
  outOfScope: string;
  stakeholders: P3Stakeholder[];
  updatedAt: string;
}

export interface P3DeliverableNode {
  id: string;
  parentId: string | null;
  title: string;
  description: string;
  dependencies: string[];
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  custodianId: string | null;
  cycleTag: string;
  linkedCardIds: string[];
  acceptanceStatus: 'pending' | 'preliminary_approved' | 'final_approved';
  createdAt: string;
  updatedAt: string;
}

export interface P3FollowUpItem {
  id: string;
  type: 'Risk' | 'Issue' | 'Change Request' | 'Improvement';
  title: string;
  eventDescription: string;
  actionableResponse: string;
  custodianId: string | null;
  thresholdDate: string | null;
  severity: 'Low' | 'Medium' | 'High';
  escalateToSponsor: boolean;
  status: 'Open' | 'In Action' | 'Closed';
  sourceActivity?: string;
  createdAt: string;
  updatedAt: string;
}

export interface P3PeerReviewEntry {
  id: string;
  gateCode: 'A07' | 'B02' | 'F03';
  cycleLabel: string;
  reviewerName: string;
  score: number;
  rootCauseNotes: string;
  createdAt: string;
}

export interface P3SatisfactionResponse {
  alignmentScore: number;
  communicationScore: number;
  progressScore: number;
  feedbackNote?: string;
  submittedAt: string;
}

export interface P3SatisfactionSurvey {
  id: string;
  cycleLabel: string;
  surveyType: 'Monthly (E01)' | 'Final (F02)';
  responses: P3SatisfactionResponse[];
  createdAt: string;
}

export interface P3CommunicationLog {
  id: string;
  activityCode: 'A10' | 'B05' | 'C04' | 'E03' | 'F06' | 'G03';
  audience: string;
  subject: string;
  message: string;
  achievements: string;
  senderRole: string;
  sentAt: string;
}

export interface P3BenefitIdea {
  id: string;
  title: string;
  targetType: 'Operational Team' | 'Future Project';
  status: 'Proposed' | 'Assigned' | 'Launched';
}

export interface P3BenefitsEvaluation {
  cycleLabel: string;
  expectedBenefits: string;
  unexpectedBenefits: string;
  potentialBenefits: string;
  disBenefits: string;
  ideas: P3BenefitIdea[];
  updatedAt: string;
}

export interface P3Workspace {
  projectId: string;
  currentCycleLabel: string;
  monthlyCycleNumber: number;
  weeklyCycleNumber: number;
  activities: Record<string, P3ActivityState>;
  projectDescription: P3ProjectDescription;
  deliverables: P3DeliverableNode[];
  followUps: P3FollowUpItem[];
  peerReviews: P3PeerReviewEntry[];
  satisfactionSurveys: P3SatisfactionSurvey[];
  communications: P3CommunicationLog[];
  benefitsEvaluation: P3BenefitsEvaluation;
  archivedSnapshotAt?: string | null;
}

// PMO AI UC Types
export interface PmoExtractedTask {
  id?: string;
  title: string;
  description: string;
  priority: 'High' | 'Medium' | 'Low';
  assigneeName?: string;
  storyPoints: number;
  suggestedColumn: string;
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
  id: string;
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
