import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { KeymapPage } from './KeymapPage';

describe('/dev/keymap', () => {
  it('lists the keys to verify and shows all four layers', () => {
    render(<KeymapPage />);
    expect(screen.getByRole('heading', { name: 'Keys to verify (7)' })).toBeInTheDocument();
    for (const name of ['Normal', 'Shift', 'AltGr (right Alt)', 'Shift + AltGr']) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    }
    expect(screen.getAllByText('ZWSP').length).toBeGreaterThan(0);
  });
});
