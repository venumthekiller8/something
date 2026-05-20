import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Home } from '../Home';

describe('<Home />', () => {
  it('renders the hero and a link to start Tier 1', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );
    // Hero copy - the descriptive paragraph appears once
    expect(
      screen.getByText(/gamified, beginner-first crash course/i),
    ).toBeInTheDocument();
    // Start CTA
    const start = screen.getByTestId('start-tier-1');
    expect(start).toBeInTheDocument();
    expect(start).toHaveAttribute('href', '/tier/1');
  });

  it('renders a link to the about / ethics brief', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );
    const aboutLink = screen.getByRole('link', { name: /ethics brief/i });
    expect(aboutLink).toHaveAttribute('href', '/about');
  });
});
