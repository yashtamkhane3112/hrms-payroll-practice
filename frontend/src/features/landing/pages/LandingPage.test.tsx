import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from '@context/ThemeContext';
import { LandingPage } from './LandingPage';

describe('LandingPage', () => {
  it('shows the headline, features, demo accounts, and login links', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </ThemeProvider>
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('payroll');
    expect(screen.getByText('What’s inside')).toBeInTheDocument();
    expect(screen.getByText('Payroll and payslips')).toBeInTheDocument();
    expect(screen.getByText('admin@hrms.local')).toBeInTheDocument();
    expect(screen.getByText('Try the salary calculator')).toBeInTheDocument();
    // Default calculator values: gross 76,000, PF 1,800, PT 200, TDS 3,900 → net 70,100.
    expect(screen.getByText('₹70,100')).toBeInTheDocument();

    const loginLinks = screen.getAllByRole('link', { name: /login/i });
    expect(loginLinks.length).toBeGreaterThan(0);
    loginLinks.forEach(link => {
      expect(link).toHaveAttribute('href', '/login');
    });
  });
});
