import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { useSettings } from '../store/settings';
import { ErrorPage } from './ErrorPage';

function Broken(): never {
  throw new Error('broken page');
}

describe('Error page', () => {
  it('shows kind words and two ways out instead of the developer screen', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    useSettings.setState({ uiLang: 'en' });
    const router = createMemoryRouter(
      [{ path: '/', element: <Broken />, errorElement: <ErrorPage /> }],
      { initialEntries: ['/'] },
    );
    render(<RouterProvider router={router} />);
    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
    expect(screen.getByText(/your saved progress is still on this device/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload the page' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Home' })).toHaveAttribute('href', '/');
    expect(screen.queryByText(/hey developer/i)).toBeNull();
  });
});
