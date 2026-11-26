import { GoogleGenAI, Type } from '@google/genai';
import { P3Workspace, Card, Column } from '../../types.js';

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

export interface P3AiAssistInput {
  actionType:
    | 'draft_description'
    | 'generate_deliverables'
    | 'suggest_followup'
    | 'generate_forecast'
    | 'synthesize_lessons'
    | 'draft_communication';
  projectName: string;
  workspace: P3Workspace;
  cards: Card[];
  columns: Column[];
  activityCode?: string;
  userNotes?: string;
}

export async function runP3AiAssist(input: P3AiAssistInput): Promise<any> {
  const ai = getAiClient();
  const { actionType, projectName, workspace, cards, columns, activityCode, userNotes } = input;

  if (actionType === 'draft_description') {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `You are an expert P3.express practitioner helping complete activity A04 (Describe the project).
Project: "${projectName}"
Existing Project Description: ${JSON.stringify(workspace.projectDescription)}
Sample Board Cards (${cards.length} total): ${JSON.stringify(cards.slice(0, 15).map(c => ({ title: c.title, stream: c.stream, priority: c.priority })))}
User Notes / Context: "${userNotes || 'Synthesize a clear, concise Project Description without corporate jargon.'}"

Return concise, practical P3.express Project Description fields avoiding vague corporate prose.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            purposeAndBenefits: { type: Type.STRING },
            expectedCost: { type: Type.STRING },
            expectedDuration: { type: Type.STRING },
            requirementsAndQuality: { type: Type.STRING },
            inScope: { type: Type.STRING },
            outOfScope: { type: Type.STRING }
          },
          required: [
            'purposeAndBenefits',
            'expectedCost',
            'expectedDuration',
            'requirementsAndQuality',
            'inScope',
            'outOfScope'
          ]
        }
      }
    });
    return JSON.parse(response.text || '{}');
  }

  if (actionType === 'generate_deliverables') {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `You are an expert P3.express practitioner facilitating A05 (Identify and plan the deliverables).
Project: "${projectName}"
Project Description: ${JSON.stringify(workspace.projectDescription)}
Existing Cards: ${JSON.stringify(cards.slice(0, 20).map(c => c.title))}
User Notes: "${userNotes || 'Create a clean hierarchy of noun-phrase deliverables.'}"

IMPORTANT P3.express rule: Deliverables MUST be named as NOUN PHRASES (outputs/products), NOT verb phrases (activities/work).
Return 4-7 top-level or nested deliverables.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            deliverables: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: 'Noun-phrase deliverable name' },
                  description: { type: Type.STRING },
                  priority: { type: Type.STRING, description: 'P0 | P1 | P2 | P3' },
                  cycleTag: { type: Type.STRING }
                },
                required: ['title', 'description', 'priority', 'cycleTag']
              }
            }
          },
          required: ['deliverables']
        }
      }
    });
    return JSON.parse(response.text || '{"deliverables":[]}');
  }

  if (actionType === 'suggest_followup') {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `You are an expert P3.express practitioner helping with ${activityCode || 'D01'} (Follow-Up Register: Risks, Issues, Change Requests).
Project: "${projectName}"
Current Deliverables (${workspace.deliverables.length}): ${JSON.stringify(workspace.deliverables.slice(0, 12).map(d => d.title))}
Existing Follow-Up Items: ${JSON.stringify(workspace.followUps.slice(0, 10).map(f => ({ type: f.type, title: f.title, status: f.status })))}
User Input / Observation: "${userNotes || 'Identify 3 concrete uncertain risk events or operational bottlenecks and actionable responses.'}"

IMPORTANT P3.express rules:
- Record the uncertain EVENT itself as a risk, not just its potential impact.
- Responses MUST be concrete and actionable (never vague like "monitor closely").`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING, description: 'Risk | Issue | Change Request | Improvement' },
                  title: { type: Type.STRING },
                  eventDescription: { type: Type.STRING },
                  actionableResponse: { type: Type.STRING },
                  severity: { type: Type.STRING, description: 'Low | Medium | High' },
                  escalateToSponsor: { type: Type.BOOLEAN }
                },
                required: ['type', 'title', 'eventDescription', 'actionableResponse', 'severity', 'escalateToSponsor']
              }
            }
          },
          required: ['items']
        }
      }
    });
    return JSON.parse(response.text || '{"items":[]}');
  }

  if (actionType === 'generate_forecast') {
    const doneCol = columns[columns.length - 1];
    const doneCards = doneCol ? cards.filter(c => c.columnId === doneCol.id).length : 0;
    const acceptedDeliverables = workspace.deliverables.filter(d => d.acceptanceStatus !== 'pending').length;
    const openFollowUps = workspace.followUps.filter(f => f.status !== 'Closed').length;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `You are a P3.express Project Manager preparing a 1-page Weekly Performance & Forecast Report (Activity C01).
Project: "${projectName}" (${workspace.currentCycleLabel})
Project Description Targets: Cost="${workspace.projectDescription.expectedCost}", Duration="${workspace.projectDescription.expectedDuration}"
Metrics:
- Deliverables: ${acceptedDeliverables}/${workspace.deliverables.length} accepted (D02)
- Board Cards: ${doneCards}/${cards.length} completed
- Open Follow-Up Register Items: ${openFollowUps}
- High-Severity Follow-Ups: ${workspace.followUps.filter(f => f.status !== 'Closed' && f.severity === 'High').map(f => f.title).join('; ') || 'None'}
Additional PM Notes: "${userNotes || ''}"

Keep the report crisp, realistic, forecast-oriented (time & cost outlook), and short enough for a single-page executive summary.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            healthSignal: { type: Type.STRING, description: 'On Track | Deviation Detected | Critical Escalation' },
            timeAndCostForecast: { type: Type.STRING },
            keyAchievements: { type: Type.ARRAY, items: { type: Type.STRING } },
            deviationsAndRecovery: { type: Type.ARRAY, items: { type: Type.STRING } },
            nextCycleFocus: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ['headline', 'healthSignal', 'timeAndCostForecast', 'keyAchievements', 'deviationsAndRecovery', 'nextCycleFocus']
        }
      }
    });
    return JSON.parse(response.text || '{}');
  }

  if (actionType === 'synthesize_lessons') {
    const surveyCount = workspace.satisfactionSurveys.length;
    const latestSurvey = workspace.satisfactionSurveys[0];
    const avgAlignment = latestSurvey?.responses?.length
      ? (latestSurvey.responses.reduce((a, r) => a + r.alignmentScore, 0) / latestSurvey.responses.length).toFixed(1)
      : 'N/A';

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `You are facilitating P3.express activity E02 (Capture lessons and plan for improvements).
Project: "${projectName}"
Anonymous Satisfaction Surveys Count: ${surveyCount}, Latest Alignment Avg: ${avgAlignment}/5
Feedback Themes (anonymized): ${latestSurvey?.responses?.map(r => r.feedbackNote).filter(Boolean).join(' | ') || 'None recorded'}
Workshop Notes: "${userNotes || ''}"

Generate 2-4 concrete, neutral, actionable improvement items for the Follow-Up Register.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            improvements: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  eventDescription: { type: Type.STRING },
                  actionableResponse: { type: Type.STRING },
                  severity: { type: Type.STRING }
                },
                required: ['title', 'eventDescription', 'actionableResponse', 'severity']
              }
            }
          },
          required: ['improvements']
        }
      }
    });
    return JSON.parse(response.text || '{"improvements":[]}');
  }

  // draft_communication
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `You are drafting a P3.express Focused Communication (${activityCode || 'C04'}).
Project: "${projectName}" (${workspace.currentCycleLabel})
Purpose of project: "${workspace.projectDescription.purposeAndBenefits}"
Recent Deliverables Accepted: ${workspace.deliverables.filter(d => d.acceptanceStatus !== 'pending').slice(0, 5).map(d => d.title).join(', ') || 'In progress'}
Open High Risks: ${workspace.followUps.filter(f => f.status !== 'Closed').slice(0, 3).map(f => f.title).join(', ') || 'None'}
Context/Notes: "${userNotes || ''}"

IMPORTANT P3.express rules:
- Focus on expected/realized ACHIEVEMENTS, not task lists or hours spent.
- Keep it short (3-5 crisp lines), clear, human, and zero corporate jargon.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          subject: { type: Type.STRING },
          achievements: { type: Type.STRING },
          message: { type: Type.STRING }
        },
        required: ['subject', 'achievements', 'message']
      }
    }
  });
  return JSON.parse(response.text || '{}');
}
