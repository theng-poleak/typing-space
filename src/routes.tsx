import type { RouteObject } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { HomePage } from './pages/HomePage';
import { ComingSoonPage } from './pages/ComingSoonPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { TestPage } from './pages/test/TestPage';
import { SettingsPage } from './pages/SettingsPage';
import { StyleguidePage } from './pages/styleguide/StyleguidePage';

/**
 * Dev-only pages. `import.meta.env.DEV` is false in production builds, so this list is
 * empty there and the dynamic import is dropped: the page is not in dist/.
 */
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: 'dev/keymap',
        lazy: async () => ({ Component: (await import('./pages/dev/KeymapPage')).KeymapPage }),
      },
    ]
  : [];

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'learn', element: <ComingSoonPage title="nav.learn" /> },
      { path: 'play', element: <ComingSoonPage title="nav.play" /> },
      { path: 'test', element: <TestPage /> },
      { path: 'settings', element: <SettingsPage /> },
      // Not linked from the app: a reference page for every token and component.
      { path: 'styleguide', element: <StyleguidePage /> },
      { path: 'progress', element: <ComingSoonPage title="nav.progress" /> },
      { path: 'help', element: <ComingSoonPage title="nav.help" /> },
      { path: 'about', element: <ComingSoonPage title="nav.about" /> },
      { path: 'privacy', element: <ComingSoonPage title="nav.privacy" /> },
      ...devRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
