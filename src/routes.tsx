import type { RouteObject } from 'react-router';
import { page } from './pageMeta';
import { AppLayout } from './components/AppLayout';
import { HomePage } from './pages/HomePage';
import { ErrorPage } from './pages/ErrorPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { TestPage } from './pages/test/TestPage';
import { SettingsPage } from './pages/SettingsPage';
import { FocusLayout } from './components/FocusLayout';
import { LearnPage } from './pages/learn/LearnPage';
import { LessonPage } from './pages/learn/LessonPage';
import { PlacementPage } from './pages/learn/PlacementPage';
import { ProgressPage } from './pages/ProgressPage';
import { GamesPage } from './pages/GamesPage';

// Games, the Journey and the reading pages load only when opened, so the first page loads
// less code. Tests load them all first (src/test/renderApp.tsx), so tests stay synchronous.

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
      {
        path: 'dev/superzero',
        lazy: async () => ({
          Component: (await import('./pages/dev/SuperZeroDemo')).SuperZeroDemo,
        }),
      },
    ]
  : [];

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <HomePage />, handle: page('meta.home') },
      { path: 'learn', element: <LearnPage />, handle: page('nav.learn') },
      { path: 'play', element: <GamesPage />, handle: page('nav.play') },
      { path: 'test', element: <TestPage />, handle: page('nav.test') },
      { path: 'settings', element: <SettingsPage />, handle: page('nav.settings') },
      // Not linked from the app: a reference page for every token and component.
      {
        path: 'styleguide',
        lazy: async () => ({
          Component: (await import('./pages/styleguide/StyleguidePage')).StyleguidePage,
        }),
      },
      { path: 'progress', element: <ProgressPage />, handle: page('nav.progress') },
      {
        path: 'journey',
        lazy: async () => ({
          Component: (await import('./pages/journey/JourneyPage')).JourneyPage,
        }),
        handle: page('journey.title'),
      },
      {
        path: 'help',
        lazy: async () => ({ Component: (await import('./pages/info/pages')).HelpPage }),
        handle: page('nav.help'),
      },
      {
        path: 'about',
        lazy: async () => ({ Component: (await import('./pages/info/pages')).AboutPage }),
        handle: page('nav.about'),
      },
      {
        path: 'privacy',
        lazy: async () => ({ Component: (await import('./pages/info/pages')).PrivacyPage }),
        handle: page('nav.privacy'),
      },
      ...devRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    // Calm screens: no menu, footer or ads (DESIGN.md).
    element: <FocusLayout />,
    errorElement: <ErrorPage />,
    children: [
      { path: 'learn/placement', element: <PlacementPage />, handle: page('nav.learn') },
      { path: 'learn/:lang/:lessonId', element: <LessonPage />, handle: page('nav.learn') },
      {
        path: 'play/key-garden',
        lazy: async () => ({ Component: (await import('./games/keyGarden/KeyGarden')).KeyGarden }),
        handle: page('game.keyGarden.name'),
      },
      {
        path: 'play/balloon-pop',
        lazy: async () => ({
          Component: (await import('./games/balloonPop/BalloonPop')).BalloonPop,
        }),
        handle: page('game.balloonPop.name'),
      },
      {
        path: 'play/cluster-builder',
        lazy: async () => ({
          Component: (await import('./games/clusterBuilder/ClusterBuilder')).ClusterBuilder,
        }),
        handle: page('game.clusterBuilder.name'),
      },
      {
        path: 'play/letter-rain',
        lazy: async () => ({
          Component: (await import('./games/letterRain/LetterRain')).LetterRain,
        }),
        handle: page('game.letterRain.name'),
      },
      {
        path: 'play/ghost-race',
        lazy: async () => ({ Component: (await import('./games/ghostRace/GhostRace')).GhostRace }),
        handle: page('game.ghostRace.name'),
      },
      {
        path: 'play/daily-sentence',
        lazy: async () => ({
          Component: (await import('./games/dailySentence/DailySentence')).DailySentence,
        }),
        handle: page('game.dailySentence.name'),
      },
      // SuperZero: only while developing, until the owner approves its art and text.
      ...(import.meta.env.DEV
        ? [
            {
              path: 'superzero',
              lazy: async () => ({
                Component: (await import('./games/superZero/SuperZero')).SuperZero,
              }),
              handle: page('game.superZero.name'),
            },
          ]
        : []),
    ],
  },
];
