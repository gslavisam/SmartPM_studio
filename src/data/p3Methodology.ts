import { P3ActivityGroup, P3ActivityState, P3Workspace } from '../types.js';

export type P3LinkedTarget =
  | 'description'
  | 'deliverables'
  | 'followup'
  | 'health'
  | 'comms'
  | 'benefits'
  | 'board'
  | 'team'
  | null;

export type P3AiActionType =
  | 'draft_description'
  | 'generate_deliverables'
  | 'suggest_followup'
  | 'generate_forecast'
  | 'synthesize_lessons'
  | 'draft_communication'
  | null;

export interface P3ActivityDef {
  code: string;
  group: P3ActivityGroup;
  groupName: string;
  title: string;
  leadRole: 'Sponsor' | 'Project Manager' | 'Team Leader' | 'Management Team';
  perspectiveTags: ('Sponsor' | 'PM' | 'Team Lead')[];
  purpose: string;
  keyActions: string[];
  commonPitfalls: string[];
  linkedTarget: P3LinkedTarget;
  linkedLabel?: string;
  isGate?: boolean;
  isCommunication?: boolean;
  aiActionType?: P3AiActionType;
  aiButtonLabel?: string;
  // Coordinates in 960x360 SVG canvas matching the iconic P3.express loop diagram
  svgX: number;
  svgY: number;
}

export const P3_GROUPS: {
  id: P3ActivityGroup;
  name: string;
  cadence: string;
  description: string;
}[] = [
  { id: 'A', name: 'Project Initiation', cadence: 'Once at start', description: 'Appoint key roles, define Project Description & Deliverables Map, assess risks, peer-review, and pass Sponsor Go/No-Go gate.' },
  { id: 'B', name: 'Monthly Initiation', cadence: 'Every month', description: 'Revise high-level plans, detail upcoming month deliverables with custodians, peer-review, and re-confirm Go/No-Go justification.' },
  { id: 'C', name: 'Weekly Management', cadence: 'Every week', description: 'Measure performance forecasts, plan recovery for deviations, align weekly work, and limit work-in-progress (WIP).' },
  { id: 'D', name: 'Daily Management', cadence: 'Every day', description: 'Capture risks, issues, and change requests immediately in Follow-Up Register and accept completed deliverables.' },
  { id: 'E', name: 'Monthly Closure', cadence: 'End of month', description: 'Collect anonymous stakeholder satisfaction, capture improvement lessons, and send achievement-focused monthly communication.' },
  { id: 'F', name: 'Project Closure', cadence: 'Once at end', description: 'Hand over the product, run final anonymous evaluation, peer-review closure, archive documents read-only, and celebrate.' },
  { id: 'G', name: 'Post-Project Management', cadence: 'Post-project cycles', description: 'Measure expected, unexpected, and dis-benefits, generate new ideas, and share realized value with the organization.' }
];

export const P3_ACTIVITIES: P3ActivityDef[] = [
  // GROUP A: Project Initiation (Tail leading into the loop)
  {
    code: 'A01',
    group: 'A',
    groupName: 'Project Initiation',
    title: 'Appoint the sponsor',
    leadRole: 'Sponsor',
    perspectiveTags: ['Sponsor', 'PM'],
    purpose: 'Establish accountable senior ownership for project justification, funding, resourcing, and high-level Go/No-Go governance.',
    keyActions: [
      'Appoint a senior manager (ideally a board member) as Project Sponsor.',
      'Ensure the Sponsor is distinct from the Project Manager (unless single-person project).',
      'Confirm Sponsor commitment to dedicate time for gate reviews and escalation decisions.'
    ],
    commonPitfalls: [
      'Using the same person as Sponsor for every project until the role loses meaning.',
      'Combining Sponsor and PM roles, causing strategic duties to be crowded out by daily work.',
      'Micro-managing delivery instead of focusing on justification and high-level decisions.'
    ],
    linkedTarget: 'team',
    linkedLabel: 'Assign P3 Roles',
    svgX: 52,
    svgY: 298
  },
  {
    code: 'A02',
    group: 'A',
    groupName: 'Project Initiation',
    title: 'Appoint the project manager',
    leadRole: 'Sponsor',
    perspectiveTags: ['Sponsor', 'PM'],
    purpose: 'Establish centralized coordination so technical experts stay focused on production while the PM acts as supporter and facilitator.',
    keyActions: [
      'Agree on project objectives and targets with the candidate PM.',
      'Select a PM with strong managerial/facilitation capability (from business side for internal projects).',
      'Assign PM responsibility for team health, safety, and psychological safety.'
    ],
    commonPitfalls: [
      'Promoting the most senior technical specialist into PM as a reward instead of a career shift.',
      'PM getting pulled into technical implementation rather than facilitating experts.',
      'Treating the PM as a boss rather than supporter, coordinator, and problem solver.'
    ],
    linkedTarget: 'team',
    linkedLabel: 'Assign PM Role',
    svgX: 90,
    svgY: 294
  },
  {
    code: 'A03',
    group: 'A',
    groupName: 'Project Initiation',
    title: 'Appoint the key team members',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM', 'Team Lead'],
    purpose: 'Bring together management team, internal Team Leaders, and Supplier PMs early so initiation estimates and plans are realistic.',
    keyActions: [
      'Identify management team members and internal production Team Leaders.',
      'Engage Supplier Project Managers or key technical specialists needed for planning.',
      'Confirm continuity so initiation planners remain key delivery members.'
    ],
    commonPitfalls: [
      'Viewing initiation planning work as wasted time if the project might receive a No-Go decision.',
      'Sponsor failing to empower the PM with sufficient say in team selection.'
    ],
    linkedTarget: 'team',
    linkedLabel: 'Configure Team & Roles',
    svgX: 128,
    svgY: 288
  },
  {
    code: 'A04',
    group: 'A',
    groupName: 'Project Initiation',
    title: 'Describe the project',
    leadRole: 'Project Manager',
    perspectiveTags: ['Sponsor', 'PM', 'Team Lead'],
    purpose: 'Align everyone on high-level purpose, expected benefits, cost/duration boundaries, scope limits, and stakeholders.',
    keyActions: [
      'Facilitate workshops to draft the Project Description with existing known facts.',
      'Document purpose & expected benefits, cost/duration targets, quality expectations, and in/out-of-scope.',
      'List key stakeholders and check archives from similar past projects.'
    ],
    commonPitfalls: [
      'Over-engineering the document with excessive detail or vague corporate statements.',
      'Failing to update the Project Description as the project evolves.'
    ],
    linkedTarget: 'description',
    linkedLabel: 'Open Project Description',
    aiActionType: 'draft_description',
    aiButtonLabel: 'AI Draft Project Description',
    svgX: 166,
    svgY: 280
  },
  {
    code: 'A05',
    group: 'A',
    groupName: 'Project Initiation',
    title: 'Identify and plan the deliverables',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM', 'Team Lead'],
    purpose: 'Bridge abstract goals and daily work using a hierarchical Deliverables Map focused on tangible outputs (noun phrases).',
    keyActions: [
      'Facilitate workshop to break down the product into noun-phrase deliverables.',
      'Capture dependencies for higher levels and priority order for lower levels.',
      'Sync deliverable items with the Delivery Board and refine Project Description if needed.'
    ],
    commonPitfalls: [
      'Listing activities/verbs ("Build login") instead of concrete deliverables ("Authentication module").',
      'Ignoring historical archives from similar completed projects.'
    ],
    linkedTarget: 'deliverables',
    linkedLabel: 'Open Deliverables Map',
    aiActionType: 'generate_deliverables',
    aiButtonLabel: 'AI Generate Deliverables Map',
    svgX: 204,
    svgY: 270
  },
  {
    code: 'A06',
    group: 'A',
    groupName: 'Project Initiation',
    title: 'Identify risks and plan responses',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM', 'Team Lead'],
    purpose: 'Proactively uncover uncertain events before they materialize and spread ownership across team Custodians.',
    keyActions: [
      'Run risk identification workshops with key team members.',
      'Record specific uncertain events and actionable responses in the Follow-Up Register.',
      'Assign a dedicated Custodian to each risk rather than overloading one person.'
    ],
    commonPitfalls: [
      'Recording vague risks or listing potential impacts instead of uncertain events.',
      'Writing unactionable responses that cannot be implemented or measured.'
    ],
    linkedTarget: 'followup',
    linkedLabel: 'Open Follow-Up Register',
    aiActionType: 'suggest_followup',
    aiButtonLabel: 'AI Suggest Initial Risks',
    svgX: 241,
    svgY: 257
  },
  {
    code: 'A07',
    group: 'A',
    groupName: 'Project Initiation',
    title: 'Have project initiation peer-reviewed',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM'],
    purpose: 'Gain an objective outside perspective from another PM to catch blind spots and strengthen cross-project learning.',
    keyActions: [
      'Invite another Project Manager or PM expert to review initiation artifacts.',
      'Record the peer-review score and root-cause findings in the Health Register.',
      'Address low scores before requesting Go/No-Go approval.'
    ],
    commonPitfalls: [
      'Reviewers hesitating to give honest critical feedback for fear of personal offense.'
    ],
    linkedTarget: 'health',
    linkedLabel: 'Open Health Register',
    svgX: 277,
    svgY: 241
  },
  {
    code: 'A08',
    group: 'A',
    groupName: 'Project Initiation',
    title: 'Make a go/no-go decision',
    leadRole: 'Sponsor',
    perspectiveTags: ['Sponsor', 'PM'],
    purpose: 'Prevent unjustifiable internal projects from creeping into execution without explicit portfolio alignment and commitment.',
    keyActions: [
      'Submit Project Description, Deliverables Map, Follow-Up, and Health Register to Sponsor.',
      'Sponsor evaluates strategic fit and justification (with portfolio layer if applicable).',
      'Record explicit Go or No-Go decision and execute contracts if external parties are involved.'
    ],
    commonPitfalls: [
      'Treating No-Go as a failure instead of a successful safeguard saving organizational resources.',
      'Starting execution merely because specialists happen to be available.'
    ],
    linkedTarget: 'description',
    linkedLabel: 'Review Justification Docs',
    isGate: true,
    svgX: 311,
    svgY: 221
  },
  {
    code: 'A09',
    group: 'A',
    groupName: 'Project Initiation',
    title: 'Kick off the project',
    leadRole: 'Project Manager',
    perspectiveTags: ['Sponsor', 'PM', 'Team Lead'],
    purpose: 'Make the approved project official, align internal and external stakeholders, and build genuine team rapport.',
    keyActions: [
      'Gather internal and external stakeholders for a dedicated kick-off event.',
      'Communicate core project purpose and expectations.',
      'Prioritize networking and team-building over dry slide walkthroughs.'
    ],
    commonPitfalls: [
      'Turning the kick-off into a dry, bureaucratic meeting reciting granular task details.'
    ],
    linkedTarget: 'comms',
    linkedLabel: 'Plan Kick-off Brief',
    svgX: 342,
    svgY: 196
  },
  {
    code: 'A10',
    group: 'A',
    groupName: 'Project Initiation',
    title: 'Conduct a focused communication',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM', 'Sponsor'],
    purpose: 'Inform the wider organization why the project started and its expected benefits so specialists stay aligned with the whole.',
    keyActions: [
      'Publish a clear visual announcement or banner for the organization.',
      'Send a short, energizing message explaining why the project exists and its benefits.'
    ],
    commonPitfalls: [
      'Dry, boring corporate announcements that fail to communicate excitement or purpose.'
    ],
    linkedTarget: 'comms',
    linkedLabel: 'Compose Announcement',
    isCommunication: true,
    aiActionType: 'draft_communication',
    aiButtonLabel: 'AI Draft Announcement',
    svgX: 368,
    svgY: 168
  },

  // GROUP B: Monthly Initiation (Left ascending arc)
  {
    code: 'B01',
    group: 'B',
    groupName: 'Monthly Initiation',
    title: 'Revise and refine the plans',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM', 'Team Lead'],
    purpose: 'Refine plans one month at a time in detail while keeping the high-level project plan synchronized with reality.',
    keyActions: [
      'Update Project Description, Deliverables Map, and Follow-Up Register using latest reality.',
      'Add practical detail and assign Custodians for deliverables targeted in the upcoming month.',
      'Consult past project archives to calibrate estimates.'
    ],
    commonPitfalls: [
      'Detailing only the next month while letting the overall high-level plan go stale.',
      'Adding excessive micro-detail beyond practical coordination needs.'
    ],
    linkedTarget: 'deliverables',
    linkedLabel: 'Refine Monthly Deliverables',
    svgX: 382,
    svgY: 132
  },
  {
    code: 'B02',
    group: 'B',
    groupName: 'Monthly Initiation',
    title: 'Have the monthly cycle peer-reviewed',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM'],
    purpose: 'Pause monthly to verify management quality via external peer review and log results in the Health Register.',
    keyActions: [
      'Have another PM or methodology expert score current monthly management artifacts.',
      'Record score and root-cause insights in the Health Register.',
      'Revisit weak activities before proceeding to the monthly Go/No-Go gate.'
    ],
    commonPitfalls: [
      'Skipping peer review or discouraging candid critique.'
    ],
    linkedTarget: 'health',
    linkedLabel: 'Log Monthly Peer Review',
    svgX: 394,
    svgY: 98
  },
  {
    code: 'B03',
    group: 'B',
    groupName: 'Monthly Initiation',
    title: 'Make a go/no-go decision',
    leadRole: 'Sponsor',
    perspectiveTags: ['Sponsor', 'PM'],
    purpose: 'Confirm every month that the project remains justifiable compared to other portfolio investments.',
    keyActions: [
      'Sponsor reviews revised monthly plans, forecasts, and Health Register.',
      'Confirm Go to proceed with the month, or No-Go to trigger orderly Project Closure (Group F).'
    ],
    commonPitfalls: [
      'Rubber-stamping monthly continuation automatically without inspecting justification.',
      'Evaluating the project in isolation instead of against portfolio priorities.'
    ],
    linkedTarget: 'description',
    linkedLabel: 'Sponsor Monthly Review',
    isGate: true,
    svgX: 414,
    svgY: 69
  },
  {
    code: 'B04',
    group: 'B',
    groupName: 'Monthly Initiation',
    title: 'Kick off the monthly cycle',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM', 'Team Lead'],
    purpose: 'Align stakeholders on the upcoming month plan while reinforcing team cohesion.',
    keyActions: [
      'Host a brief, positive monthly kick-off gathering with team and key stakeholders.',
      'Walk through upcoming monthly goals and reinforce team spirit.'
    ],
    commonPitfalls: [
      'Making the monthly kick-off a dry status lecture instead of a team-building alignment.'
    ],
    linkedTarget: 'comms',
    linkedLabel: 'Monthly Kick-off Notes',
    svgX: 444,
    svgY: 47
  },
  {
    code: 'B05',
    group: 'B',
    groupName: 'Monthly Initiation',
    title: 'Conduct a focused communication',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM'],
    purpose: 'Share expected monthly achievements and key risks so everyone understands how their role connects to the goal.',
    keyActions: [
      'Send a concise message highlighting expected achievements and top risks for the month.'
    ],
    commonPitfalls: [
      'Listing long task checklists instead of focusing clearly on expected achievements.'
    ],
    linkedTarget: 'comms',
    linkedLabel: 'Compose Monthly Update',
    isCommunication: true,
    aiActionType: 'draft_communication',
    aiButtonLabel: 'AI Draft Monthly Brief',
    svgX: 482,
    svgY: 36
  },

  // GROUP C: Weekly Management (Outer cycle loop right/bottom)
  {
    code: 'C01',
    group: 'C',
    groupName: 'Weekly Management',
    title: 'Measure and report performance',
    leadRole: 'Project Manager',
    perspectiveTags: ['Sponsor', 'PM'],
    purpose: 'Track real progress against project targets with realistic forecasts and keep stakeholders informed with short, clear reports.',
    keyActions: [
      'Measure deliverable progress and produce realistic time/cost forecasts.',
      'Send tailored reports to stakeholders (always including a 1-page concise summary).',
      'Verify stakeholders received, understood, and are satisfied with the report format.'
    ],
    commonPitfalls: [
      'Measuring effort/hours spent instead of progress toward deliverables and goals.',
      'Sending overly dense multi-page reports without a 1-page executive version.'
    ],
    linkedTarget: 'comms',
    linkedLabel: 'Open 1-Page Forecast Report',
    aiActionType: 'generate_forecast',
    aiButtonLabel: 'AI Generate 1-Page Forecast',
    svgX: 678,
    svgY: 112
  },
  {
    code: 'C02',
    group: 'C',
    groupName: 'Weekly Management',
    title: 'Plan responses for deviations',
    leadRole: 'Project Manager',
    perspectiveTags: ['Sponsor', 'PM', 'Team Lead'],
    purpose: 'Correct deviations early, address root causes, or escalate to Sponsor if targets must be revised.',
    keyActions: [
      'Facilitate recovery planning when C01 shows variance from targets.',
      'Prioritize solving systemic root causes over short-term firefighting.',
      'Seek Sponsor approval if targets must be revised and record recurring triggers in Follow-Up Register.'
    ],
    commonPitfalls: [
      'Writing wishful statements ("work 15% faster") instead of actionable recovery steps.',
      'Ignoring root causes and staying stuck in permanent firefighting.'
    ],
    linkedTarget: 'followup',
    linkedLabel: 'Log Deviation / Root Cause',
    svgX: 668,
    svgY: 152
  },
  {
    code: 'C03',
    group: 'C',
    groupName: 'Weekly Management',
    title: 'Kick off the weekly cycle',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM', 'Team Lead'],
    purpose: 'Align teams for the upcoming week, surface immediate risks, and actively limit Work-In-Progress (WIP).',
    keyActions: [
      'Review upcoming weekly deliverables across team leads / members.',
      'Capture upcoming weekly risks/issues in the Follow-Up Register.',
      'Encourage finishing in-progress deliverables before starting new ones (WIP discipline).'
    ],
    commonPitfalls: [
      'Turning the meeting into a performance audit (belongs in C01) or deep problem-solving (D01).',
      'Letting the weekly alignment drag on too long.'
    ],
    linkedTarget: 'board',
    linkedLabel: 'Inspect WIP on Delivery Board',
    svgX: 644,
    svgY: 186
  },
  {
    code: 'C04',
    group: 'C',
    groupName: 'Weekly Management',
    title: 'Conduct a focused communication',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM', 'Team Lead'],
    purpose: 'Prevent conflicts across individuals, teams, and suppliers with a brief weekly alignment message.',
    keyActions: [
      'Send a short weekly brief covering what will be delivered, key risks, and response plans.'
    ],
    commonPitfalls: [
      'Overloading the weekly brief with excessive granular detail.'
    ],
    linkedTarget: 'comms',
    linkedLabel: 'Compose Weekly Brief',
    isCommunication: true,
    aiActionType: 'draft_communication',
    aiButtonLabel: 'AI Draft Weekly Brief',
    svgX: 608,
    svgY: 206
  },

  // GROUP D: Daily Management (Inner core circle)
  {
    code: 'D01',
    group: 'D',
    groupName: 'Daily Management',
    title: 'Manage risks, issues, and change requests',
    leadRole: 'Management Team',
    perspectiveTags: ['PM', 'Team Lead', 'Sponsor'],
    purpose: 'Capture every risk, issue, and change request immediately and drive measurable action through assigned Custodians.',
    keyActions: [
      'Record new risks, issues, or change requests immediately in the Follow-Up Register.',
      'Assign a Custodian and design an actionable, measurable response.',
      'Escalate critical items to the Sponsor and set closure thresholds.'
    ],
    commonPitfalls: [
      'Relying on memory or scattered notes instead of immediate Follow-Up Register capture.',
      'Only firefighting active issues while neglecting proactive risk management.'
    ],
    linkedTarget: 'followup',
    linkedLabel: 'Open Follow-Up Register',
    aiActionType: 'suggest_followup',
    aiButtonLabel: 'AI Suggest Actionable Response',
    svgX: 540,
    svgY: 96
  },
  {
    code: 'D02',
    group: 'D',
    groupName: 'Daily Management',
    title: 'Accept completed deliverables',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM', 'Team Lead', 'Sponsor'],
    purpose: 'Keep WIP low and quality high by reviewing and preliminarily accepting truly finished deliverables daily.',
    keyActions: [
      'Review completed deliverables promptly with Team Leaders or Supplier PMs.',
      'Grant preliminary acceptance only when 100% done (verify DoD / acceptance criteria).',
      'Seek Sponsor/customer acceptance early for major critical deliverables.'
    ],
    commonPitfalls: [
      'Delaying approvals out of fear of responsibility, creating hidden pending bottlenecks.',
      'Marking nearly-complete deliverables as done when remaining edge cases still exist.'
    ],
    linkedTarget: 'deliverables',
    linkedLabel: 'Accept Deliverables (D02)',
    svgX: 576,
    svgY: 112
  },

  // GROUP E: Monthly Closure (Descending arc)
  {
    code: 'E01',
    group: 'E',
    groupName: 'Monthly Closure',
    title: 'Evaluate stakeholder satisfaction',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM', 'Sponsor'],
    purpose: 'Detect dissatisfaction early across team members, customers, and suppliers via short anonymous surveys.',
    keyActions: [
      'Send a brief anonymous monthly questionnaire to all influential stakeholders & team members.',
      'Review strictly aggregate scores in the Health Register to protect participant trust.'
    ],
    commonPitfalls: [
      'Surveying only a few representatives or making the survey too long.',
      'Inspecting individual answers in small teams and compromising perceived anonymity.'
    ],
    linkedTarget: 'health',
    linkedLabel: 'Open Anonymous Pulse (E01)',
    svgX: 656,
    svgY: 224
  },
  {
    code: 'E02',
    group: 'E',
    groupName: 'Monthly Closure',
    title: 'Capture lessons and plan for improvements',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM', 'Team Lead'],
    purpose: 'Leverage team wisdom to turn monthly lessons and satisfaction feedback into concrete improvements.',
    keyActions: [
      'Facilitate a structured workshop (e.g., Delphi / neutral framing) after E01 results.',
      'Record concrete improvement items in the Follow-Up Register with assigned Custodians.'
    ],
    commonPitfalls: [
      'Allowing anchoring on one vocal opinion instead of collecting anonymous neutral inputs.'
    ],
    linkedTarget: 'followup',
    linkedLabel: 'Log Improvements in Follow-Up',
    aiActionType: 'synthesize_lessons',
    aiButtonLabel: 'AI Synthesize Improvement Plan',
    svgX: 626,
    svgY: 254
  },
  {
    code: 'E03',
    group: 'E',
    groupName: 'Monthly Closure',
    title: 'Conduct a focused communication',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM', 'Team Lead'],
    purpose: 'Thank contributors and unify the team around monthly achievements rather than raw effort.',
    keyActions: [
      'Send a short message (a few lines) celebrating monthly achievements and thanking the team.'
    ],
    commonPitfalls: [
      'Focusing on hours worked instead of tangible achievements, or using corporate jargon.'
    ],
    linkedTarget: 'comms',
    linkedLabel: 'Compose Monthly Celebration',
    isCommunication: true,
    aiActionType: 'draft_communication',
    aiButtonLabel: 'AI Draft Appreciation Note',
    svgX: 590,
    svgY: 274
  },

  // GROUP F: Project Closure (Exit path)
  {
    code: 'F01',
    group: 'F',
    groupName: 'Project Closure',
    title: 'Hand over the product',
    leadRole: 'Project Manager',
    perspectiveTags: ['Sponsor', 'PM', 'Team Lead'],
    purpose: 'Obtain official customer/internal approval and transition remaining operational tasks cleanly so projects do not linger frozen.',
    keyActions: [
      'Verify all major deliverables have received final acceptance.',
      'Hand over product to internal or external customer and transfer minor follow-on tasks to support.'
    ],
    commonPitfalls: [
      'Letting nearly-finished projects drag on indefinitely without formal closure.'
    ],
    linkedTarget: 'deliverables',
    linkedLabel: 'Verify Final Handover',
    svgX: 718,
    svgY: 222
  },
  {
    code: 'F02',
    group: 'F',
    groupName: 'Project Closure',
    title: 'Evaluate stakeholder satisfaction',
    leadRole: 'Project Manager',
    perspectiveTags: ['Sponsor', 'PM'],
    purpose: 'Record overall end-of-project stakeholder satisfaction in the Health Register for organizational learning.',
    keyActions: [
      'Distribute the final concise anonymous satisfaction survey covering the whole project.',
      'Record aggregate metrics in the Health Register.'
    ],
    commonPitfalls: [
      'Omitting key stakeholders or breaching anonymity on small participant sets.'
    ],
    linkedTarget: 'health',
    linkedLabel: 'Final Satisfaction Survey',
    svgX: 738,
    svgY: 248
  },
  {
    code: 'F03',
    group: 'F',
    groupName: 'Project Closure',
    title: 'Have the closing activity group peer-reviewed',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM'],
    purpose: 'Ensure closure completeness and feed organization-wide project management maturity trends.',
    keyActions: [
      'Request peer review of closure activities and record the score in the Health Register.'
    ],
    commonPitfalls: [
      'Skipping final peer review once delivery work is finished.'
    ],
    linkedTarget: 'health',
    linkedLabel: 'Log Closure Peer Review',
    svgX: 760,
    svgY: 270
  },
  {
    code: 'F04',
    group: 'F',
    groupName: 'Project Closure',
    title: 'Archive the project documents',
    leadRole: 'Project Manager',
    perspectiveTags: ['PM'],
    purpose: 'Preserve clear, read-only project knowledge in one safe location so future teams never reinvent the wheel.',
    keyActions: [
      'Ensure Project Description, Deliverables Map, Follow-Up, and Health Registers are clear to outsiders.',
      'Create a centralized, backed-up, read-only project archive snapshot.'
    ],
    commonPitfalls: [
      'Scattering files across personal folders or writing context-heavy notes unreadable 6 months later.'
    ],
    linkedTarget: 'benefits',
    linkedLabel: 'Create Read-Only Archive',
    svgX: 784,
    svgY: 286
  },
  {
    code: 'F05',
    group: 'F',
    groupName: 'Project Closure',
    title: 'Celebrate!',
    leadRole: 'Project Manager',
    perspectiveTags: ['Sponsor', 'PM', 'Team Lead'],
    purpose: 'Acknowledge shared effort meaningfully before releasing the project team.',
    keyActions: [
      'Organize an enjoyable team/organization celebration prior to releasing team members.'
    ],
    commonPitfalls: [
      'Turning celebration into a stiff, dry corporate ceremony with long speeches.'
    ],
    linkedTarget: 'comms',
    linkedLabel: 'Log Closure Milestone',
    svgX: 810,
    svgY: 294
  },
  {
    code: 'F06',
    group: 'F',
    groupName: 'Project Closure',
    title: 'Conduct a focused communication',
    leadRole: 'Sponsor',
    perspectiveTags: ['Sponsor', 'PM'],
    purpose: 'Sponsor announces project closure organization-wide and publicly thanks contributors.',
    keyActions: [
      'Sponsor sends a clear, positive closure announcement thanking all team members.'
    ],
    commonPitfalls: [
      'Sending negative or silent messaging if a project was cancelled after a No-Go decision.'
    ],
    linkedTarget: 'comms',
    linkedLabel: 'Sponsor Closure Message',
    isCommunication: true,
    aiActionType: 'draft_communication',
    aiButtonLabel: 'AI Draft Closure Note',
    svgX: 836,
    svgY: 292
  },

  // GROUP G: Post-Project Management (Final right loop)
  {
    code: 'G01',
    group: 'G',
    groupName: 'Post-Project Management',
    title: 'Evaluate the benefits',
    leadRole: 'Sponsor',
    perspectiveTags: ['Sponsor'],
    purpose: 'Verify whether the project actually delivered its expected benefits while spotting unexpected benefits and dis-benefits.',
    keyActions: [
      'Measure realized expected benefits, unexpected benefits, potential benefits, and dis-benefits.',
      'Include non-monetary value such as reputation, capability, and gained knowledge.'
    ],
    commonPitfalls: [
      'Sponsor delegating benefit evaluation without supervision or writing vague unmeasurable prose.'
    ],
    linkedTarget: 'benefits',
    linkedLabel: 'Open Benefits Evaluation',
    svgX: 896,
    svgY: 266
  },
  {
    code: 'G02',
    group: 'G',
    groupName: 'Post-Project Management',
    title: 'Generate new ideas',
    leadRole: 'Sponsor',
    perspectiveTags: ['Sponsor', 'PM'],
    purpose: 'Convert post-project insights into actionable operational tweaks or proposals for future projects.',
    keyActions: [
      'Review G01 findings collaboratively with operational stakeholders and other sponsors.',
      'Define concrete actions for operational teams or candidate future project charters.'
    ],
    commonPitfalls: [
      'Evaluating each project strictly in isolation or recording unactionable ideas.'
    ],
    linkedTarget: 'benefits',
    linkedLabel: 'Manage Improvement Ideas',
    svgX: 874,
    svgY: 236
  },
  {
    code: 'G03',
    group: 'G',
    groupName: 'Post-Project Management',
    title: 'Conduct a focused communication',
    leadRole: 'Sponsor',
    perspectiveTags: ['Sponsor'],
    purpose: 'Remind the organization that projects exist to generate lasting value and share realized benefits transparently.',
    keyActions: [
      'Share concise realized benefits and improvement plans broadly across the organization.'
    ],
    commonPitfalls: [
      'Treating benefit outcomes as overly confidential instead of sharing learnings openly.'
    ],
    linkedTarget: 'comms',
    linkedLabel: 'Share Realized Benefits',
    isCommunication: true,
    aiActionType: 'draft_communication',
    aiButtonLabel: 'AI Draft Benefits Brief',
    svgX: 856,
    svgY: 264
  }
];

export function createInitialP3Workspace(projectId: string, projectName = 'Project'): P3Workspace {
  const now = new Date().toISOString();
  const activities: Record<string, P3ActivityState> = {};

  P3_ACTIVITIES.forEach((act, idx) => {
    let status: P3ActivityState['status'] = 'pending';
    let gateDecision: P3ActivityState['gateDecision'] = act.isGate ? 'pending' : undefined;

    // Seed Project Semantra (p1) at an active Weekly/Daily stage so users immediately see live cycle flow
    if (projectId === 'p1') {
      if (act.group === 'A') {
        status = 'completed';
        if (act.isGate) gateDecision = 'go';
      } else if (act.code === 'B01' || act.code === 'B02' || act.code === 'B03' || act.code === 'B04' || act.code === 'B05') {
        status = 'completed';
        if (act.isGate) gateDecision = 'go';
      } else if (act.code === 'C01' || act.code === 'D01') {
        status = 'in_progress';
      }
    } else if (idx < 3) {
      status = 'in_progress';
    }

    activities[act.code] = {
      code: act.code,
      status,
      notes: '',
      checklistDone: status === 'completed' ? act.keyActions.map((_, i) => i) : [],
      gateDecision,
      updatedAt: now
    };
  });

  const isSemantra = projectId === 'p1';

  return {
    projectId,
    currentCycleLabel: isSemantra ? 'Month 2 · Week 3' : 'Initiation · Cycle 1',
    monthlyCycleNumber: isSemantra ? 2 : 1,
    weeklyCycleNumber: isSemantra ? 3 : 1,
    activities,
    projectDescription: {
      purposeAndBenefits: isSemantra
        ? 'Build a unified minimalist project management workspace aligned with P3.express to cut planning overhead by 40% while maintaining enterprise traceability.'
        : `Define core purpose, expected measurable benefits, and strategic justification for ${projectName}.`,
      expectedCost: isSemantra ? '€45,000 internal engineering capacity' : 'TBD',
      expectedDuration: isSemantra ? '3 Monthly Cycles (12 Weeks)' : 'TBD',
      requirementsAndQuality: isSemantra
        ? 'All deliverables verified via Definition of Done, zero-pill clean interface, full dual-theme legibility, and native JSON RTM import support.'
        : 'Define quality thresholds, acceptance criteria, and key non-functional constraints.',
      inScope: isSemantra
        ? '33-activity P3.express cycle tracker, 4 core registers, role/custodian assignments, Kanban/Table delivery sync, and 1-page C01 forecasts.'
        : 'Core deliverables included in this project.',
      outOfScope: isSemantra
        ? 'Enterprise ERP billing integrations and multi-tenant SSO provisioning.'
        : 'Explicitly excluded capabilities to protect focus.',
      stakeholders: isSemantra
        ? [
            { id: 'stk_1', name: 'Slaviša G.', role: 'Project Manager', organization: 'Internal', influence: 'High', preferredReportFormat: '1-Page Weekly Forecast (C01)' },
            { id: 'stk_2', name: 'Marko P.', role: 'Sponsor / Executive', organization: 'Internal', influence: 'High', preferredReportFormat: 'Monthly Go/No-Go Brief (B03)' },
            { id: 'stk_3', name: 'Ana S.', role: 'Design Team Leader', organization: 'Internal', influence: 'Medium', preferredReportFormat: 'Deliverables Map & Kanban' }
          ]
        : [],
      updatedAt: now
    },
    deliverables: isSemantra
      ? [
          {
            id: 'del_1',
            parentId: null,
            title: 'Core P3.express Governance Platform',
            description: 'Interactive 33-activity cycle navigator and Sponsor Go/No-Go workflow.',
            dependencies: [],
            priority: 'P0',
            custodianId: 'm1',
            cycleTag: 'Month 2',
            linkedCardIds: ['card1', 'card3'],
            acceptanceStatus: 'preliminary_approved',
            createdAt: now,
            updatedAt: now
          },
          {
            id: 'del_2',
            parentId: 'del_1',
            title: 'Follow-Up & Health Register Module',
            description: 'Immediate risk/issue capture with Custodian tracking and anonymous satisfaction surveys.',
            dependencies: ['del_1'],
            priority: 'P0',
            custodianId: 'm4',
            cycleTag: 'Month 2',
            linkedCardIds: ['card4'],
            acceptanceStatus: 'pending',
            createdAt: now,
            updatedAt: now
          },
          {
            id: 'del_3',
            parentId: null,
            title: 'Requirement Traceability JSON Importer',
            description: 'Instantaneous bulk parser mapping enterprise requirements into Kanban deliverables.',
            dependencies: [],
            priority: 'P1',
            custodianId: 'm2',
            cycleTag: 'Month 2',
            linkedCardIds: ['card5'],
            acceptanceStatus: 'preliminary_approved',
            createdAt: now,
            updatedAt: now
          }
        ]
      : [],
    followUps: isSemantra
      ? [
          {
            id: 'fu_1',
            type: 'Risk',
            title: 'High Work-In-Progress across parallel UI streams',
            eventDescription: 'Multiple frontend views entering refinement simultaneously may delay D02 deliverable acceptance.',
            actionableResponse: 'Enforce strict WIP cap of 3 active items per Team Leader during Weekly Kick-off (C03).',
            custodianId: 'm1',
            thresholdDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
            severity: 'Medium',
            escalateToSponsor: false,
            status: 'In Action',
            sourceActivity: 'C03',
            createdAt: now,
            updatedAt: now
          },
          {
            id: 'fu_2',
            type: 'Improvement',
            title: 'Streamline weekly executive reporting to 1 page',
            eventDescription: 'Stakeholders requested shorter forecast summaries focused on variance and next-week risks.',
            actionableResponse: 'Adopt single-page C01 Forecast template with automated board velocity calculation.',
            custodianId: 'm3',
            thresholdDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
            severity: 'Low',
            escalateToSponsor: false,
            status: 'Open',
            sourceActivity: 'E02',
            createdAt: now,
            updatedAt: now
          }
        ]
      : [],
    peerReviews: isSemantra
      ? [
          {
            id: 'pr_1',
            gateCode: 'A07',
            cycleLabel: 'Project Initiation',
            reviewerName: 'Elena V. (External PM)',
            score: 8,
            rootCauseNotes: 'Clear noun-phrase deliverables and realistic cost boundaries. Strengthened Custodian spread on Follow-Up items.',
            createdAt: now
          },
          {
            id: 'pr_2',
            gateCode: 'B02',
            cycleLabel: 'Month 2 Initiation',
            reviewerName: 'Elena V. (External PM)',
            score: 9,
            rootCauseNotes: 'High alignment between Deliverables Map and weekly WIP limits.',
            createdAt: now
          }
        ]
      : [],
    satisfactionSurveys: isSemantra
      ? [
          {
            id: 'surv_1',
            cycleLabel: 'Month 1',
            surveyType: 'Monthly (E01)',
            responses: [
              { alignmentScore: 4, communicationScore: 5, progressScore: 4, feedbackNote: 'Focused weekly communications save meeting time.', submittedAt: now },
              { alignmentScore: 5, communicationScore: 4, progressScore: 4, feedbackNote: 'Would like faster D02 acceptance turnaround.', submittedAt: now },
              { alignmentScore: 4, communicationScore: 4, progressScore: 5, submittedAt: now }
            ],
            createdAt: now
          }
        ]
      : [],
    communications: isSemantra
      ? [
          {
            id: 'comm_1',
            activityCode: 'B05',
            audience: 'All Project Stakeholders',
            subject: 'Month 2 Focus: Core Registers & Delivery Sync',
            message: 'This month we are delivering the unified P3.express Cycle Map and 4 Core Registers. Key risk is parallel WIP; Custodians will keep weekly queues under 3 items.',
            achievements: 'Initiation passed Go/No-Go (A08) and JSON RTM Importer is operational.',
            senderRole: 'Project Manager',
            sentAt: now
          }
        ]
      : [],
    benefitsEvaluation: {
      cycleLabel: isSemantra ? 'Pre-Closure Baseline' : 'Cycle 1',
      expectedBenefits: isSemantra ? 'Reduced coordination overhead and clearer Sponsor gate accountability.' : '',
      unexpectedBenefits: '',
      potentialBenefits: '',
      disBenefits: '',
      ideas: [],
      updatedAt: now
    },
    archivedSnapshotAt: null
  };
}
