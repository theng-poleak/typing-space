import { Outlet } from 'react-router';
import { useDocumentSettings } from './useDocumentSettings';

/**
 * Calm layout for lessons and the placement check (DESIGN.md): no top bar, menu, footer
 * or ads. Each page brings its own small Exit link.
 */
export function FocusLayout() {
  useDocumentSettings();
  return (
    <div className="min-h-screen bg-bg text-text">
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-[var(--content-max)] px-4 py-6 focus:outline-none"
      >
        <Outlet />
      </main>
    </div>
  );
}
