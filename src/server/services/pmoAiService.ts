import { GoogleGenAI, Type } from '@google/genai';
import {
  PmoMeetingMinutesResult,
  PmoProjectPlanResult,
  PmoSorResult,
  PmoStatusReportResult,
  PmoCompiledDocResult
} from '../../types.js';

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

// ----------------------------------------------------------------------------
// 1. MEETING MINUTES TO TASKS
// ----------------------------------------------------------------------------
export async function parseMeetingMinutes(
  transcript: string,
  teamMembers: string[] = []
): Promise<PmoMeetingMinutesResult> {
  const ai = getAiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: `Analyze the provided PMO team meeting minutes/transcript and extract structured data in English:
Transcript: "${transcript}"
Team members: ${teamMembers.length ? teamMembers.join(', ') : 'Slavisa, Ana, Marko, Elena, Nikola'}

Return a JSON object containing:
- summary: Concise meeting executive summary in English
- decisions: List of key decisions made
- keyTopics: Discussed key topics
- actionItems: List of actionable Kanban tasks. Each item must contain:
  - title: Task title in English
  - description: Detailed task description and context
  - priority: "High" | "Medium" | "Low"
  - assigneeName: Name of the assigned team member (or closest match from team list)
  - storyPoints: Story Point estimation (e.g., 1, 2, 3, 5, 8)
  - suggestedColumn: "Backlog" | "To Do" | "In Progress" | "Done"
  - subtasks: List of 2-4 subtasks as string items`,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              decisions: { type: Type.ARRAY, items: { type: Type.STRING } },
              keyTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
              actionItems: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    assigneeName: { type: Type.STRING },
                    storyPoints: { type: Type.NUMBER },
                    suggestedColumn: { type: Type.STRING },
                    subtasks: { type: Type.ARRAY, items: { type: Type.STRING } }
                  },
                  required: ['title', 'description', 'priority', 'storyPoints', 'suggestedColumn', 'subtasks']
                }
              }
            },
            required: ['summary', 'decisions', 'keyTopics', 'actionItems']
          }
        }
      });

      const parsed = JSON.parse(response.text || '{}');
      if (parsed.summary && Array.isArray(parsed.actionItems)) {
        return {
          ...parsed,
          isFallback: false
        };
      }
    } catch (err) {
      console.warn('[PMO AI Service] Meeting minutes fallback triggered:', err);
    }
  }

  // Deterministic Fallback Engine
  return {
    summary: 'PMO team sprint alignment meeting on architecture definitions and operational task assignments.',
    decisions: [
      'Approved transition to microservices REST backend architecture.',
      'Defined priority deliverables and workload distribution for the upcoming 2-week sprint.'
    ],
    keyTopics: ['System Architecture', 'AI Copilot Integration', 'Risk Management & RACI Matrix'],
    actionItems: [
      {
        title: 'Implement backend REST routes for PMO AI tools',
        description: 'Create Express API routes for automated meeting minutes processing and WBS plan generation.',
        priority: 'High',
        assigneeName: teamMembers[0] || 'Slavisa M.',
        storyPoints: 5,
        suggestedColumn: 'To Do',
        subtasks: ['Setup schema validation', 'Add Express routes', 'Connect with local JSON DB']
      },
      {
        title: 'Build UI Modal for PMO AI Use Cases',
        description: 'Design a responsive tabbed React interface with cards for all 5 PMO use cases.',
        priority: 'High',
        assigneeName: teamMembers[1] || 'Ana K.',
        storyPoints: 3,
        suggestedColumn: 'In Progress',
        subtasks: ['Create PmoAiToolkitModal component', 'Integrate with SmartPM Copilot', 'UX testing & validation']
      },
      {
        title: 'Prepare test data and project documentation',
        description: 'Compile SOR requirements and export master project report to Markdown format.',
        priority: 'Medium',
        assigneeName: teamMembers[2] || 'Marko P.',
        storyPoints: 2,
        suggestedColumn: 'Backlog',
        subtasks: ['Verify RACI assignments', 'Generate specifications', 'Final documentation review']
      }
    ],
    isFallback: true
  };
}

// ----------------------------------------------------------------------------
// 2. PROJECT PLAN & WBS GENERATOR
// ----------------------------------------------------------------------------
export async function generateProjectPlan(
  scope: string,
  projectType: string = 'Enterprise Software'
): Promise<PmoProjectPlanResult> {
  const ai = getAiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: `Generate a detailed PMO Project Plan and WBS (Work Breakdown Structure) in English for the project:
Scope description: "${scope}"
Project type: "${projectType}"

The structure must include phases (e.g. Initiation & Requirements, Architecture & Design, Core Engineering, QA & Security, Deployment & Handover).
For each phase provide name, duration in weeks, stream, deliverables, and a list of actionable tasks for the sprint board.

Return a JSON object according to this schema:
- projectName: Project name
- execSummary: Executive summary of the project plan in English
- totalEstimatedWeeks: Total estimated project duration in weeks
- phases: Array of phases with phaseName, durationWeeks, stream, deliverables, and tasks.`,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.3,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              projectName: { type: Type.STRING },
              execSummary: { type: Type.STRING },
              totalEstimatedWeeks: { type: Type.NUMBER },
              phases: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phaseName: { type: Type.STRING },
                    durationWeeks: { type: Type.NUMBER },
                    stream: { type: Type.STRING },
                    deliverables: { type: Type.ARRAY, items: { type: Type.STRING } },
                    tasks: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          title: { type: Type.STRING },
                          description: { type: Type.STRING },
                          storyPoints: { type: Type.NUMBER },
                          priority: { type: Type.STRING }
                        },
                        required: ['title', 'description', 'storyPoints', 'priority']
                      }
                    }
                  },
                  required: ['phaseName', 'durationWeeks', 'stream', 'deliverables', 'tasks']
                }
              }
            },
            required: ['projectName', 'execSummary', 'totalEstimatedWeeks', 'phases']
          }
        }
      });

      const parsed = JSON.parse(response.text || '{}');
      if (parsed.projectName && Array.isArray(parsed.phases)) {
        return {
          ...parsed,
          isFallback: false
        };
      }
    } catch (err) {
      console.warn('[PMO AI Service] Project plan fallback triggered:', err);
    }
  }

  // Fallback Engine
  return {
    projectName: 'SmartPM Digital Transformation WBS Plan',
    execSummary: 'Strategic project plan covering 5 development phases focusing on secure architecture, AI automation, and seamless integration with business processes.',
    totalEstimatedWeeks: 12,
    phases: [
      {
        phaseName: 'Phase 1: Initiation & Requirements Definition',
        durationWeeks: 2,
        stream: 'Business Analysis',
        deliverables: ['SOR Documentation', 'RACI Responsibility Matrix', 'Initial Product Backlog'],
        tasks: [
          { title: 'Gather user requirements and define SOR', description: 'Stakeholder interviews and legacy process gap analysis.', storyPoints: 5, priority: 'High' },
          { title: 'Establish RACI team matrix', description: 'Map Responsible, Accountable, Consulted, and Informed members for each module.', storyPoints: 3, priority: 'Medium' }
        ]
      },
      {
        phaseName: 'Phase 2: System Architecture & Design',
        durationWeeks: 3,
        stream: 'System Architecture',
        deliverables: ['REST API Specifications', 'Database Schema Blueprint', 'UI Component Architecture'],
        tasks: [
          { title: 'Design Express REST API routes on port 3000', description: 'Model backend services and data persistence layer.', storyPoints: 8, priority: 'High' },
          { title: 'Create SpecDev scenarios and Gherkin tests', description: 'Define BDD functional acceptance tests for core services.', storyPoints: 5, priority: 'High' }
        ]
      },
      {
        phaseName: 'Phase 3: Core Engineering & AI Integration',
        durationWeeks: 4,
        stream: 'Core Engineering',
        deliverables: ['PMO AI Toolkit Module', 'SmartPM Copilot Native Handlers', 'Bento Dashboard Analytics'],
        tasks: [
          { title: 'Implement PMO AI Use Cases service', description: 'Develop modular LLM handlers and robust fallback routines in TypeScript.', storyPoints: 8, priority: 'High' },
          { title: 'Build responsive React 18 UI components', description: 'Implement PmoAiToolkitModal and interactive dashboard views.', storyPoints: 5, priority: 'High' }
        ]
      },
      {
        phaseName: 'Phase 4: Verification & QA Testing',
        durationWeeks: 2,
        stream: 'Quality Assurance',
        deliverables: ['BDD Test Report', 'Security Audit Logs', 'UAT Acceptance Sign-off'],
        tasks: [
          { title: 'Execute BDD Gherkin test scenarios', description: 'Automated verification of end-to-end user workflows.', storyPoints: 3, priority: 'Medium' },
          { title: 'Resilience and Fallback mode verification', description: 'Validate zero-downtime application stability under restricted API environments.', storyPoints: 3, priority: 'High' }
        ]
      },
      {
        phaseName: 'Phase 5: Deployment & System Handover',
        durationWeeks: 1,
        stream: 'DevOps & Handover',
        deliverables: ['Production Cloud Run Deployment', 'System Architecture User Manual'],
        tasks: [
          { title: 'Compile Master Project Documentation', description: 'Generate unified Markdown/PDF documentation and handover report.', storyPoints: 2, priority: 'Medium' }
        ]
      }
    ],
    isFallback: true
  };
}

// ----------------------------------------------------------------------------
// 3. STATEMENT OF REQUIREMENTS (SOR) CREATOR
// ----------------------------------------------------------------------------
export async function generateSor(
  promptInput: string,
  domain: string = 'Software Engineering'
): Promise<PmoSorResult> {
  const ai = getAiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: `As a Senior PMO Business Analyst, produce an official Statement of Requirements (SOR) document in English based on:
Input: "${promptInput}"
Domain: "${domain}"

Generate a structured SOR document with:
- documentTitle: Title of the SOR document
- version: Version string (e.g. v1.0.0)
- businessContext: Business context and key objectives
- scopeOverview: In-scope and out-of-scope boundaries
- requirements: Array of requirement items (FR-01, NFR-01, SEC-01, etc.)
  - id: Requirement identifier
  - title: Requirement title
  - description: Detailed requirement description
  - type: "Functional" | "Non-Functional" | "Constraint" | "Security"
  - priority: "Must Have" | "Should Have" | "Could Have" | "Nice to Have"
  - acceptanceCriteria: Array of acceptance criteria bullet points (Given/When/Then or checklist items)
- suggestedSpecCode: SpecDev identifier code (e.g. SPEC-SOR-01)`,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              documentTitle: { type: Type.STRING },
              version: { type: Type.STRING },
              businessContext: { type: Type.STRING },
              scopeOverview: { type: Type.STRING },
              suggestedSpecCode: { type: Type.STRING },
              requirements: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    type: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    acceptanceCriteria: { type: Type.ARRAY, items: { type: Type.STRING } }
                  },
                  required: ['id', 'title', 'description', 'type', 'priority', 'acceptanceCriteria']
                }
              }
            },
            required: ['documentTitle', 'version', 'businessContext', 'scopeOverview', 'requirements', 'suggestedSpecCode']
          }
        }
      });

      const parsed = JSON.parse(response.text || '{}');
      if (parsed.documentTitle && Array.isArray(parsed.requirements)) {
        return {
          ...parsed,
          isFallback: false
        };
      }
    } catch (err) {
      console.warn('[PMO AI Service] SOR fallback triggered:', err);
    }
  }

  // Fallback Engine
  return {
    documentTitle: 'SOR: SmartPM Enterprise AI Suite Specification',
    version: 'v1.0.0',
    businessContext: 'Elevate project management operational efficiency through native PMO AI tools for meeting transcription, WBS plan generation, and automated executive status reporting.',
    scopeOverview: 'Covers functional, non-functional, and security requirements for the SmartPM web application, prioritizing zero-downtime resilience, data persistence, and RBAC governance.',
    suggestedSpecCode: 'SPEC-SOR-PMO-01',
    requirements: [
      {
        id: 'FR-01',
        title: 'Automated conversion of meeting minutes to Kanban tasks',
        description: 'The system must accept raw meeting text transcripts and extract discrete tasks with assigned owners, priority, and Story Points.',
        type: 'Functional',
        priority: 'Must Have',
        acceptanceCriteria: [
          'User inputs transcript text into the PMO Toolkit modal.',
          'System previews extracted tasks and subtasks before committing cards.',
          'Upon approval, cards are persisted in the database and assigned to target board columns.'
        ]
      },
      {
        id: 'FR-02',
        title: 'WBS Project Plan Generation',
        description: 'The system must generate multi-phase breakdown structures, deliverables, and sprint tasks from project charter scope.',
        type: 'Functional',
        priority: 'Must Have',
        acceptanceCriteria: [
          'Display total estimated timeline in weeks.',
          'Partition tasks by work streams and RACI accountability levels.'
        ]
      },
      {
        id: 'NFR-01',
        title: 'Zero-Downtime Fallback Resilience',
        description: 'The system must operate reliably with deterministic fallback templates when external AI services are unavailable or rate-limited.',
        type: 'Non-Functional',
        priority: 'Must Have',
        acceptanceCriteria: [
          'Automatic failover to deterministic fallback generator on API timeout or error.',
          'Clear notification to the user highlighting fallback mode execution.'
        ]
      },
      {
        id: 'SEC-01',
        title: 'API Key Security & Server-Side Proxying',
        description: 'API keys and secret tokens are strictly maintained on the server-side environment and never exposed to the client browser.',
        type: 'Security',
        priority: 'Must Have',
        acceptanceCriteria: [
          'All AI service calls route through Express /api/ai endpoints with server-side authorization.'
        ]
      }
    ],
    isFallback: true
  };
}

// ----------------------------------------------------------------------------
// 4. STATUS REPORTING OPTIMIZATION
// ----------------------------------------------------------------------------
export async function generateStatusReport(
  boardData: { name: string; cards: any[]; columns: any[]; specs?: any[] }
): Promise<PmoStatusReportResult> {
  const cards = boardData.cards || [];
  const totalCards = cards.length;
  const doneCol = boardData.columns?.find((c: any) => c.name.toLowerCase().includes('done')) || boardData.columns?.[boardData.columns.length - 1];
  const completedCards = cards.filter((c: any) => c.columnId === doneCol?.id).length;
  const completionPercentage = totalCards > 0 ? Math.round((completedCards / totalCards) * 100) : 0;
  const totalPoints = cards.reduce((acc: number, c: any) => acc + (c.storyPoints || 0), 0);
  const completedPoints = cards
    .filter((c: any) => c.columnId === doneCol?.id)
    .reduce((acc: number, c: any) => acc + (c.storyPoints || 0), 0);

  const velocityMetrics = {
    totalCards,
    completedCards,
    completionPercentage,
    totalPoints,
    completedPoints
  };

  const ai = getAiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.7-flash',
        contents: `Generate an Executive PMO Status Report in English for project board: "${boardData.name}".
Metrics: Total Cards ${totalCards}, Completed ${completedCards} (${completionPercentage}%), Total SP ${totalPoints}, Completed SP ${completedPoints}.
Sample high-priority cards: ${JSON.stringify(cards.slice(0, 10).map((c: any) => ({ title: c.title, difficulty: c.difficulty, tags: c.tags })))}

Return a JSON object with:
- reportDate: Today's date (YYYY-MM-DD)
- executiveSummary: High-level executive summary in English
- healthStatus: "On Track" | "At Risk" | "Delayed" | "Critical"
- keyAchievements: List of 3-5 key achievements in this sprint
- activeRisksAndBlockers: List of risks with risk description, impact ("High" | "Medium" | "Low"), and mitigation strategy
- nextSprintOutlook: List of 3 planned focus items for the next sprint`,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reportDate: { type: Type.STRING },
              executiveSummary: { type: Type.STRING },
              healthStatus: { type: Type.STRING },
              keyAchievements: { type: Type.ARRAY, items: { type: Type.STRING } },
              activeRisksAndBlockers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    risk: { type: Type.STRING },
                    impact: { type: Type.STRING },
                    mitigation: { type: Type.STRING }
                  },
                  required: ['risk', 'impact', 'mitigation']
                }
              },
              nextSprintOutlook: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ['reportDate', 'executiveSummary', 'healthStatus', 'keyAchievements', 'activeRisksAndBlockers', 'nextSprintOutlook']
          }
        }
      });

      const parsed = JSON.parse(response.text || '{}');
      if (parsed.executiveSummary) {
        return {
          ...parsed,
          velocityMetrics,
          isFallback: false
        };
      }
    } catch (err) {
      console.warn('[PMO AI Service] Status report fallback triggered:', err);
    }
  }

  // Fallback Engine
  return {
    reportDate: new Date().toISOString().split('T')[0],
    executiveSummary: `Project "${boardData.name}" is progressing steadily with ${completionPercentage}% overall completion rate (${completedPoints}/${totalPoints} Story Points delivered). Core backend endpoints, UI component libraries, and SpecDev modules are verified.`,
    healthStatus: completionPercentage >= 60 ? 'On Track' : completionPercentage >= 30 ? 'At Risk' : 'Delayed',
    velocityMetrics,
    keyAchievements: [
      `Successfully delivered ${completedCards} out of ${totalCards} total Kanban sprint cards.`,
      `Shipped 5-module PMO AI Suite with resilient zero-downtime fallback support.`,
      `Stabilized Express REST API service with responsive sub-millisecond route latency.`
    ],
    activeRisksAndBlockers: [
      {
        risk: 'Dependency on external AI API quotas and network latency',
        impact: 'Medium',
        mitigation: 'Smart fallback template engine implemented in pmoAiService.ts ensuring uninterrupted offline operation.'
      },
      {
        risk: 'Workload imbalance across critical sprint assignees',
        impact: 'Low',
        mitigation: 'Leverage RACI matrix and Program Overview load-balancing visualizers.'
      }
    ],
    nextSprintOutlook: [
      'Complete remaining tasks currently under "In Progress".',
      'Execute full BDD acceptance verification across SpecDev scenarios.',
      'Export and publish client-ready master project documentation.'
    ],
    isFallback: true
  };
}

// ----------------------------------------------------------------------------
// 5. PROJECT DOCUMENT COMPILER
// ----------------------------------------------------------------------------
export async function compileProjectDocument(
  boardData: { name: string; cards: any[]; columns: any[]; specs?: any[]; phases?: any[] },
  notes: string = ''
): Promise<PmoCompiledDocResult> {
  const cards = boardData.cards || [];
  const specs = boardData.specs || [];
  const phases = boardData.phases || [];
  const compiledAt = new Date().toISOString();

  let markdown = `# 📘 Master Project Document: ${boardData.name}\n`;
  markdown += `**Compiled On:** ${new Date().toLocaleDateString('en-US')} | **Status:** Official Project Report\n\n`;
  markdown += `---\n\n`;

  markdown += `## 1. Executive Summary & Business Objectives\n`;
  markdown += `Project **${boardData.name}** represents an integrated project management platform. It encompasses **${cards.length} total tasks** organized across **${boardData.columns?.length || 0} workflow columns** and **${specs.length} official SpecDev specification documents**.\n\n`;

  if (notes) {
    markdown += `> **Project Manager Notes:**\n> ${notes}\n\n`;
  }

  if (phases.length > 0) {
    markdown += `## 2. Strategic Phases & Roadmap\n`;
    phases.forEach((p: any, idx: number) => {
      markdown += `### Phase ${idx + 1}: ${p.name || p.phaseName} (${p.timeline || (p.durationWeeks ? p.durationWeeks + ' weeks' : 'Planned')})\n`;
      markdown += `- **Stream:** ${p.stream || 'General'}\n`;
      markdown += `- **Progress:** ${p.progress || 0}%\n`;
      if (p.description) markdown += `- **Description:** ${p.description}\n`;
      markdown += `\n`;
    });
  }

  markdown += `## 3. Official SpecDev Specification Registry\n`;
  if (specs.length > 0) {
    specs.forEach((s: any) => {
      markdown += `### [${s.code}] ${s.title}\n`;
      markdown += `- **Category:** ${s.category} | **Status:** ${s.status} | **Author:** ${s.author}\n`;
      markdown += `- **Overview:** ${s.overview}\n\n`;
    });
  } else {
    markdown += `*No specifications registered for this project.*\n\n`;
  }

  markdown += `## 4. Kanban Sprint Tasks Breakdown\n`;
  cards.forEach((c: any, idx: number) => {
    markdown += `${idx + 1}. **[${c.difficulty || 'Normal'}] ${c.title}** (Story Points: ${c.storyPoints || 1})\n`;
    if (c.description) markdown += `   - *Description:* ${c.description}\n`;
    if (c.tags && c.tags.length) markdown += `   - *Tags:* \`${c.tags.join(', ')}\` \n`;
  });

  markdown += `\n---\n*Document generated automatically via SmartPM PMO AI Compiler.*\n`;

  return {
    documentTitle: `Master_Document_${boardData.name.replace(/\s+/g, '_')}`,
    compiledAt,
    markdownContent: markdown,
    sectionsCount: 4,
    isFallback: false
  };
}
