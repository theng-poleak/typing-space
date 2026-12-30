import type { RouteObject } from 'react-router';
import { AppLayout } from './components/AppLayout';
import { HomePage } from './pages/HomePage';
import { ComingSoonPage } from './pages/ComingSoonPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { TestPage } from './pages/test/TestPage';
import { SettingsPage } from './pages/SettingsPage';
import { StyleguidePage } from './pages/styleguide/StyleguidePage';
import { FocusLayout } from './components/FocusLayout';
import { LearnPage } from './pages/learn/LearnPage';
import { LessonPage } from './pages/learn/LessonPage';
import { PlacementPage } from './pages/learn/PlacementPage';
import { ProgressPage } from './pages/ProgressPage';
import { KeyGarden } from './games/keyGarden/KeyGarden';
import { BalloonPop } from './games/balloonPop/BalloonPop';
import { ClusterBuilder } from './games/clusterBuilder/ClusterBuilder';
import { GamesPage } from './pages/GamesPage';
import { LetterRain } from './games/letterRain/LetterRain';
import { GhostRace } from './games/ghostRace/GhostRace';
import { DailySentence } from './games/dailySentence/DailySentence';
import { JourneyPage } from './pages/journey/JourneyPage';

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
      { path: 'learn', element: <LearnPage /> },
      { path: 'play', element: <GamesPage /> },
      { path: 'test', element: <TestPage /> },
      { path: 'settings', element: <SettingsPage /> },
      // Not linked from the app: a reference page for every token and component.
      { path: 'styleguide', element: <StyleguidePage /> },
      { path: 'progress', element: <ProgressPage /> },
      { path: 'journey', element: <JourneyPage /> },
      { path: 'help', element: <ComingSoonPage title="nav.help" /> },
      { path: 'about', element: <ComingSoonPage title="nav.about" /> },
      { path: 'privacy', element: <ComingSoonPage title="nav.privacy" /> },
      ...devRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    // Calm screens: no menu, footer or ads (DESIGN.md).
    element: <FocusLayout />,
    children: [
      { path: 'learn/placement', element: <PlacementPage /> },
      { path: 'learn/:lang/:lessonId', element: <LessonPage /> },
      { path: 'play/key-garden', element: <KeyGarden /> },
      { path: 'play/balloon-pop', element: <BalloonPop /> },
      { path: 'play/cluster-builder', element: <ClusterBuilder /> },
      { path: 'play/letter-rain', element: <LetterRain /> },
      { path: 'play/ghost-race', element: <GhostRace /> },
      { path: 'play/daily-sentence', element: <DailySentence /> },
    ],
  },
];
