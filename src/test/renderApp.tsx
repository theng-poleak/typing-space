import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router';
import { routes } from '../routes';

/** Load every lazy route once and return a copy of the routes with nothing left to load. */
async function resolveRoutes(list: readonly RouteObject[]): Promise<RouteObject[]> {
  return Promise.all(
    list.map(async (route): Promise<RouteObject> => {
      const { lazy, children, ...rest } = route;
      const loaded = typeof lazy === 'function' ? await lazy() : {};
      const kids = children ? await resolveRoutes(children) : undefined;
      return { ...rest, ...loaded, ...(kids ? { children: kids } : {}) } as RouteObject;
    }),
  );
}

// Loaded when a test file first imports this module (after its vi.mock calls), so page
// tests render at once and mocks still apply to the pages.
const resolved: RouteObject[] = await resolveRoutes(routes);

/** Render the whole app at a given URL, for page-level tests. */
export function renderApp(path = '/') {
  const router = createMemoryRouter(resolved, { initialEntries: [path] });
  return { router, ...render(<RouterProvider router={router} />) };
}
