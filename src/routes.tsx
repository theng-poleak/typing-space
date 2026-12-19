import type { RouteObject } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { HomePage } from './pages/HomePage';
import { ComingSoonPage } from './pages/ComingSoonPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { TestPage } from './pages/test/TestPage';

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'learn', element: <ComingSoonPage title="nav.learn" /> },
      { path: 'play', element: <ComingSoonPage title="nav.play" /> },
      { path: 'test', element: <TestPage /> },
      { path: 'progress', element: <ComingSoonPage title="nav.progress" /> },
      { path: 'help', element: <ComingSoonPage title="nav.help" /> },
      { path: 'about', element: <ComingSoonPage title="nav.about" /> },
      { path: 'privacy', element: <ComingSoonPage title="nav.privacy" /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
