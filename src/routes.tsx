import type { RouteObject } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { HomePage } from './pages/HomePage';
import { ComingSoonPage } from './pages/ComingSoonPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { TestPage } from './pages/test/TestPage';
import { SettingsPage } from './pages/SettingsPage';
import { StyleguidePage } from './pages/styleguide/StyleguidePage';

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
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
