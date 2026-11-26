import WorkspaceShell from './components/WorkspaceShell.tsx';

export default function App() {
  return (
    <div className="w-full h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col overflow-hidden">
      <WorkspaceShell />
    </div>
  );
}
