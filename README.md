# SmartPM AIStudio

**SmartPM AIStudio** is a next-generation, AI-enabled Project Management Office (PMO) platform designed to unify high-level strategic planning, rigorous requirements engineering, and execution-level Agile tracking within a single-screen, highly cohesive workspace. 

The platform features a beautiful, responsive, and performance-optimized user interface (available in both Light and Dark modes) paired with a robust Express backend and advanced Google Gemini AI capabilities to dramatically accelerate software development and program management lifecycles.

---

## 1. Project Purpose & Philosophy

Traditional project management tools suffer from a critical disconnect: high-level requirements (SORs), engineering specifications (SpecDev), and execution-level tasks (Kanban) are scattered across different platforms, leading to document drift, lost context, and misaligned team members.

**SmartPM AIStudio** acts as a unified source of truth, offering a cohesive, specification-driven approach to development:
*   **Requirements First**: Convert meeting notes and project briefs into structured Statement of Requirements (SOR).
*   **Spec-Driven Development (SpecDev)**: Link technical and functional requirements with Gherkin-style Acceptance Criteria.
*   **Execution Alignment**: Direct mapping between specifications and live Kanban tasks.
*   **RACI Responsibility Matrix**: Explicit accountability for every deliverable at the task level.
*   **Automated Oversight**: AI-driven analysis of bottlenecks, progress tracking, and executive status reporting.

---

## 2. Core Functional Modules

### 📈 Bento Operational Analytics (Dashboard)
A dense, high-fidelity data visualization layout tracking the health, velocity, and capacity of active work streams.
*   **Velocity Tracker**: Real-time representation of completed versus total Story Points.
*   **Workflow Distribution**: Visual breakdown of tasks across status columns (Backlog, To Do, In Progress, Done).
*   **Complexity & Difficulty Mix**: Heatmap classifying tasks by difficulty level ('Easy', 'Medium', 'Hard') mapped against Story Points.
*   **Cumulative Activity Timeline**: Visualized workstream logs showing the cumulative build-up of closed tasks.

### 📋 Strategic & Financial Program Overview
A high-level multi-project portfolio tracker for program directors and executive stakeholders.
*   **Executive KPIs**: Real-time monitoring of project sponsors, allocated budgets, and timeline windows.
*   **Phase-Level Milestone Tracking**: Visual gantt/roadmap timeline detailing progress across distinct strategic phases.
*   **Stream Allocation Matrix**: Cross-workstream resource utilization highlighting critical paths.

### 🗂️ RACI-Driven Kanban Board
An interactive, responsive drag-and-drop workspace that acts as the execution heart of the platform.
*   **HTML5 Drag-and-Drop**: Fluid, performant card movement across columns with real-time state persistence.
*   **Granular Subtasks**: Toggleable checklists with individual completion states and cumulative card progress percentages.
*   **RACI Assignments**: Full support for assigning distinct roles on every single card:
    *   **R - Responsible**: The direct executor of the task.
    *   **A - Accountable**: The single owner who approves final work.
    *   **C - Consulted**: Subject matter experts (multi-select).
    *   **I - Informed**: Key stakeholders kept in the loop (multi-select).
*   **Activity Logs & Comments**: Rich discussion audits for every card, showing developer commentary and automated system updates.

### 📐 SpecDev Hub (Specification-Driven Development)
The ultimate bridge between product specification and engineering execution.
*   **Technical Specifications**: Manage structured documents specifying overview, system architecture, version changelogs (e.g., v1.0.0, v1.1.0), and authors.
*   **Gherkin Acceptance Scenarios**: Create and manage detailed Given-When-Then criteria mapped directly to specifications.
*   **Linked Kanban Cards**: Interactively bind specifications to execution cards, allowing managers to inspect specification completion based on live sprint states.

### 🔌 Webhook & Automation Hub Simulator (P3 Hub)
A live simulator demonstrating how external developer tools (GitHub, GitLab, CI/CD pipelines) interact with SmartPM AIStudio.
*   **Pull Request Merged Events**: Simulates a developer merging a Pull Request, which automatically transitions linked Kanban cards to 'Done'.
*   **Commit Pushed Events**: Simulates a commit push, automatically appending commit details, branch info, and authors into the card's comment log as a secure audit trail.
*   **CI/CD Build Failure Trigger**: Simulates pipeline breakages, automatically flagging affected cards as "Blocked" with high-contrast alert indicators.

---

## 3. PMO AI Suite (PM_AI_UC Studio)

Powered by the **Google Gemini API** (`gemini-3.6-flash`), the platform embeds five tailored AI-driven engines natively (no external python dependencies) to automate core PMO workflows:

### 1. Meeting Minutes to Tasks
*   **Input**: Raw, unstructured meeting transcripts or whiteboard notes.
*   **AI Action**: Parses transcripts, identifies key decisions, extracts action items, assigns priority, and maps suggested assignees.
*   **Output**: Automatically populates the Kanban Backlog with beautifully structured cards, title, descriptions, and metadata.

### 2. Project Plan & WBS (Work Breakdown Structure) Generator
*   **Input**: High-level project charter, goals, or scope descriptions.
*   **AI Action**: Decomposes scope into logical project streams, sequential delivery phases, critical milestones, and fundamental deliverables.
*   **Output**: Creates a structured roadmap and allows one-click bulk import of WBS deliverables as scheduled tasks directly onto your active Board.

### 3. Statement of Requirements (SOR) Creation
*   **Input**: Vague ideas or partial requirements prompts.
*   **AI Action**: Authors a professional, multi-page business requirements document outlining business context, objectives, functional requirements, non-functional requirements, and Gherkin acceptance criteria.
*   **Output**: Imports generated requirements into the SpecDev Hub as a formalized versioned specification.

### 4. Status Reporting Optimization
*   **Input**: Live board state, card completion percentages, and open specifications.
*   **AI Action**: Evaluates sprint performance, highlights workstream blockages, identifies high work-in-progress (WIP) overload, and outlines actionable recommendations.
*   **Output**: Generates executive narrative summaries and detailed slides ready for leadership presentation.

### 5. Project Document Compiler
*   **Input**: Live board cards, linked specs, current roadmap phases, and custom coordinator notes.
*   **AI Action**: Synthesizes execution-level data and requirements into a single, cohesive Master Project Document.
*   **Output**: Compiles executive briefs, technical logs, RACI responsibilities, and sprint velocity into a formal, downloadable Markdown report.

---

## 4. Technical Architecture

The platform is designed as a modern, full-stack, single-page application:

```
+--------------------------------------------------------------+
|                     Client (React + Vite)                    |
|  - UI: Tailwind CSS, Motion (animations)                     |
|  - Visualization: Recharts, Lucide Icons                     |
|  - State: Modular React Hooks, LocalStorage Cache            |
+------------------------------+-------------------------------+
                               | REST API
                               v
+--------------------------------------------------------------+
|                    Express Backend (Node.js)                 |
|  - Port: 3000 (0.0.0.0 bind for Cloud Run / Ingress)         |
|  - DB Engine: File-based JSON persistence (db.ts / db.json)   |
|  - AI Engine: Google GenAI SDK (@google/genai)               |
+--------------------------------------------------------------+
```

### Key Technologies:
*   **Frontend**: React (v18+), Vite, Tailwind CSS, Motion, Recharts.
*   **Backend**: Node.js, Express, TypeScript, Google GenAI SDK.
*   **Persistence**: Structured, auto-seeding file-based database (`db.json`) ensuring persistent data across sessions.

---

## 5. Session Workspace Persistence & Reset
To support demonstration scenarios and simulate clean user sessions, SmartPM AIStudio includes two convenient reset mechanisms:
1.  **Logout Reset**: Clicking the red `LogOut` icon in the top header cleans client states, wipes cookies, resets the backend database to factory default data, and returns you to the secure login prompt.
2.  **Factory Reset**: Selecting "Factory Reset Workspace" from the `Tools` dropdown immediately seeds the database back to default project specifications, active boards, and RACI metrics without disrupting your current login session.

---

*SmartPM AIStudio — Bridging the gap between executive strategy and developer execution with native, server-side Artificial Intelligence.*
